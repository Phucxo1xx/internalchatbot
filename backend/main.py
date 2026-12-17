import io
import json
import os
import re
import shutil
import traceback
import uuid
from contextlib import asynccontextmanager
from typing import List, Optional
from urllib.parse import quote, urlparse

import chromadb
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles
from langchain_community.document_loaders import PyPDFLoader
from langchain_ollama import OllamaEmbeddings, OllamaLLM
from langchain_text_splitters import RecursiveCharacterTextSplitter
from passlib.context import CryptContext
import requests
from pydantic import BaseModel

# Thư viện xử lý xuất/đọc file Word (.docx)
import docx
from docx import Document
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Pt, RGBColor

# Thư viện xử lý file Excel (.xlsx, .xls)
import openpyxl
import pandas as pd


# ---------------------------------------------------------
# 0. KHỞI TẠO ĐƯỜNG DẪN & CSDL FILE JSON
# ---------------------------------------------------------
DATA_DIR = "./data"
UPLOAD_DIR = "./uploaded_docs"
os.makedirs(DATA_DIR, exist_ok=True)
os.makedirs(UPLOAD_DIR, exist_ok=True)

DOCS_META_FILE = os.path.join(DATA_DIR, "documents_meta.json")
USERS_FILE = os.path.join(DATA_DIR, "users.json")
CONTACTS_FILE = os.path.join(DATA_DIR, "contacts.json")
MEETINGS_FILE = os.path.join(DATA_DIR, "meetings.json")
TASKS_FILE = os.path.join(DATA_DIR, "tasks.json")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def load_json(filepath, default_data):
    if not os.path.exists(filepath):
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(default_data, f, ensure_ascii=False, indent=2)
        return default_data
    with open(filepath, "r", encoding="utf-8") as f:
        try:
            return json.load(f)
        except Exception:
            return default_data

def save_json(filepath, data):
    with open(filepath, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def load_users():
    default_users = {
        "ADMIN01": {
            "name": "Quản trị viên Hệ thống",
            "role": "admin",
            "password_hash": pwd_context.hash("123"),
            "is_active": True
        },
        "NV001": {
            "name": "Nguyễn Văn A",
            "role": "hr",
            "password_hash": pwd_context.hash("123"),
            "is_active": True
        },
        "NV002": {
            "name": "Trần Thị B",
            "role": "it",
            "password_hash": pwd_context.hash("123"),
            "is_active": True
        }
    }
    return load_json(USERS_FILE, default_users)

def save_users(users_data):
    save_json(USERS_FILE, users_data)

def load_contacts():
    default_contacts = [
        {"user_id": "ADMIN01", "name": "Quản trị viên Hệ thống", "email": "admin@corp.com", "department": "Ban Giám Đốc", "position": "IT Admin"},
        {"user_id": "NV001", "name": "Nguyễn Văn A", "email": "nva.hr@corp.com", "department": "Nhân sự (HR)", "position": "HR Manager"},
        {"user_id": "NV002", "name": "Trần Thị B", "email": "ttb.it@corp.com", "department": "Kỹ thuật (IT)", "position": "Lead Engineer"}
    ]
    return load_json(CONTACTS_FILE, default_contacts)

def save_contacts(contacts_data):
    save_json(CONTACTS_FILE, contacts_data)

def load_meetings():
    default_meetings = [
        {
            "id": "MTG001",
            "title": "Họp Triển khai Dự án AI Q4/2026",
            "date": "2026-10-12",
            "start_time": "09:00",
            "end_time": "10:30",
            "location": "Phòng Họp A - Tầng 3",
            "lead": "Quản trị viên Hệ thống",
            "secretary": "NV001",
            "secretary_name": "Nguyễn Văn A",
            "summary": "1. Chốt tiến độ triển khai Local RAG Chatbot.\n2. Phân công phòng IT hoàn thiện hạ tầng server Air-Gapped trước ngày 20/10.\n3. Đánh giá cao giao diện quản trị mới.",
            "attendees": [
                {"user_id": "ADMIN01", "name": "Quản trị viên Hệ thống", "status": "present", "reason": ""},
                {"user_id": "NV001", "name": "Nguyễn Văn A", "status": "present", "reason": ""},
                {"user_id": "NV002", "name": "Trần Thị B", "status": "absent", "reason": "Bận lịch công tác đột xuất tại Chi nhánh Bình Dương"}
            ]
        }
    ]
    return load_json(MEETINGS_FILE, default_meetings)

def save_meetings(meetings_data):
    save_json(MEETINGS_FILE, meetings_data)

def load_tasks():
    default_tasks = [
        {
            "id": "TASK001",
            "title": "Nâng cấp Hạ tầng Server Air-Gapped",
            "description": "Cấu hình tối ưu hóa ChromaDB và Ollama trên máy chủ nội bộ.",
            "department": "it",
            "assignee_id": "NV002",
            "assignee_name": "Trần Thị B",
            "priority": "Cao",
            "status": "in_progress",
            "created_at": "2026-10-01",
            "deadline": "2026-10-15"
        },
        {
            "id": "TASK002",
            "title": "Rà soát Sổ tay Nhân viên Q4",
            "description": "Cập nhật các quy định mới về chính sách bảo mật dữ liệu.",
            "department": "hr",
            "assignee_id": "NV001",
            "assignee_name": "Nguyễn Văn A",
            "priority": "Trung bình",
            "status": "todo",
            "created_at": "2026-10-05",
            "deadline": "2026-10-25"
        }
    ]
    return load_json(TASKS_FILE, default_tasks)

def save_tasks(tasks_data):
    save_json(TASKS_FILE, tasks_data)


# ---------------------------------------------------------
# 1. LIFESPAN EVENT HANDLER
# ---------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    load_users()
    load_contacts()
    load_meetings()
    load_tasks()
    try:
        response = requests.get("http://localhost:11434/api/tags", timeout=3)
        if response.status_code == 200:
            print("\n" + "=" * 50)
            print("[HEALTH CHECK] Ket noi Ollama Local thanh cong!")
            print("=" * 50 + "\n")
    except Exception:
        print("\n" + "!" * 50)
        print("[WARNING] Khong the ket noi toi Ollama!")
        print("  Vui long dam bao dich vu 'ollama serve' dang chay.")
        print("!" * 50 + "\n")
    yield


app = FastAPI(title="Local Air-Gapped RAG Enterprise API", lifespan=lifespan)

# Thư mục lưu các tài nguyên branding do admin upload
BRANDING_UPLOAD_DIR = "uploads"
os.makedirs(BRANDING_UPLOAD_DIR, exist_ok=True)
app.mount("/static", StaticFiles(directory=BRANDING_UPLOAD_DIR), name="static")

# ---------------------------------------------------------
# 2. CẤU HÌNH CORS
# ---------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------
# 3. KHỞI TẠO OLLAMA, CHROMADB
# ---------------------------------------------------------
llm = OllamaLLM(model="qwen2.5:3b", base_url="http://localhost:11434")
embeddings = OllamaEmbeddings(model="nomic-embed-text", base_url="http://localhost:11434")

chroma_client = chromadb.PersistentClient(path="./chroma_db")
COLLECTION_NAME = "company_knowledge_base"
collection = chroma_client.get_or_create_collection(name=COLLECTION_NAME)


# ---------------------------------------------------------
# 4. SCHEMAS (PYDANTIC MODELS)
# ---------------------------------------------------------
class LoginRequest(BaseModel):
    user_id: str
    password: str

class UserManageRequest(BaseModel):
    admin_role: str
    user_id: str
    name: str
    role: str
    password: Optional[str] = None
    is_active: bool = True

class UpdateDocumentMetaRequest(BaseModel):
    filename: str
    category_tag: str
    access_role: str
    allow_download: Optional[str] = "role_based"  # "role_based" | "all" | "admin_only"
    admin_role: str = "guest"

class ContactRequest(BaseModel):
    user_id: str
    name: str
    email: str
    department: str
    position: str
    admin_role: str = "guest"

class AttendeeItem(BaseModel):
    user_id: str
    name: str
    status: str
    reason: Optional[str] = ""

class MeetingRequest(BaseModel):
    id: Optional[str] = None
    title: str
    date: str
    start_time: str
    end_time: str
    location: str
    lead: Optional[str] = "Chưa chọn"
    secretary: Optional[str] = "NV001"
    secretary_name: Optional[str] = "Nguyễn Văn A"
    summary: Optional[str] = ""
    attendees: List[AttendeeItem] = []
    user_id: Optional[str] = "GUEST"
    user_role: Optional[str] = "guest"

class TaskRequest(BaseModel):
    id: Optional[str] = None
    title: str
    description: Optional[str] = ""
    department: str
    assignee_id: Optional[str] = "ALL"
    assignee_name: Optional[str] = "Tất cả thành viên"
    priority: Optional[str] = "Trung bình"
    status: Optional[str] = "todo"
    deadline: str
    user_id: Optional[str] = "ADMIN01"
    user_role: Optional[str] = "admin"

class UpdateTaskStatusRequest(BaseModel):
    task_id: str
    status: str
    user_id: str

class Message(BaseModel):
    role: str
    content: str

class ChatRequest(BaseModel):
    messages: List[Message]
    user_role: str
    language: Optional[str] = "vi"


# ---------------------------------------------------------
# 5. API QUẢN LÝ USER
# ---------------------------------------------------------
@app.post("/api/login")
async def login(request: LoginRequest):
    users = load_users()
    user_id = request.user_id.strip().upper()

    if user_id not in users:
        raise HTTPException(status_code=401, detail="Mã nhân viên không tồn tại trên hệ thống!")

    user = users[user_id]
    if not user.get("is_active", True):
        raise HTTPException(
            status_code=403, 
            detail="Tài khoản nhân viên này đã bị vô hiệu hóa! Vui lòng liên hệ Admin."
        )

    if not pwd_context.verify(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Mật khẩu không chính xác!")

    return {
        "status": "success",
        "user": {
            "user_id": user_id,
            "name": user["name"],
            "role": user["role"]
        }
    }

# ========================================================
# Quản lí dung lượng lưu trữ dữ liệu trên hệ thống
#=========================================================

def get_dir_size(path: str) -> int:
    total_size = 0
    if not os.path.exists(path):
        return 0
    for dirpath, _, filenames in os.walk(path):
        for f in filenames:
            fp = os.path.join(dirpath, f)
            if not os.path.islink(fp):
                total_size += os.path.getsize(fp)
    return total_size

def format_size(size_bytes: int) -> str:
    if size_bytes == 0:
        return "0 B"
    if size_bytes >= 1024 * 1024 * 1024:
        return f"{round(size_bytes / (1024 ** 3), 2)} GB"
    if size_bytes >= 1024 * 1024:
        return f"{round(size_bytes / (1024 ** 2), 2)} MB"
    return f"{round(size_bytes / 1024, 1)} KB"

# Cập nhật API /api/documents
@app.get("/api/documents")
async def get_documents():
    try:
        docs = []
        if os.path.exists(UPLOAD_DIR):
            files = os.listdir(UPLOAD_DIR)
            for idx, file_name in enumerate(files):
                file_path = os.path.join(UPLOAD_DIR, file_name)
                file_size = os.path.getsize(file_path) if os.path.isfile(file_path) else 0
                file_size_mb = format_size(file_size)
                
                doc_tag = "Nội bộ"
                doc_access = "all"
                doc_allow_download = "role_based"

                try:
                    res = collection.get(where={"file_name": file_name}, limit=1)
                    if res and res.get("metadatas") and res["metadatas"]:
                        doc_tag = res["metadatas"][0].get("category_tag", "Nội bộ")
                        doc_access = res["metadatas"][0].get("access", "all")
                        doc_allow_download = res["metadatas"][0].get("allow_download", "role_based")
                except Exception:
                    pass

                docs.append({
                    "id": f"uploaded_{idx}",
                    "name": file_name,
                    "type": "PDF" if file_name.lower().endswith(".pdf") else "DOC",
                    "size": file_size_mb,
                    "uploadedBy": "System Admin",
                    "date": "2026-10-15",
                    "access": doc_access,
                    "allow_download": doc_allow_download,
                    "tag": doc_tag,
                    "chunks": "VectorDB",
                    "status": "Ready"
                })

        # Đo dung lượng thực tế từ đĩa cứng
        chroma_bytes = get_dir_size("./chroma_db")
        upload_bytes = get_dir_size(UPLOAD_DIR)
        total_bytes = chroma_bytes + upload_bytes

        return {
            "documents": docs,
            "storage_info": {
                "vector_db_size": format_size(chroma_bytes),
                "uploaded_files_size": format_size(upload_bytes),
                "total_storage_size": format_size(total_bytes)
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/admin/users")
async def get_all_users(admin_role: str = "guest"):
    if admin_role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ Admin mới có quyền xem danh sách User!")
    
    users = load_users()
    user_list = []
    for uid, uinfo in users.items():
        user_list.append({
            "user_id": uid,
            "name": uinfo["name"],
            "role": uinfo["role"],
            "is_active": uinfo.get("is_active", True)
        })
    return {"users": user_list}


@app.post("/api/admin/manage-user")
async def manage_user(request: UserManageRequest):
    if request.admin_role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ Admin mới có quyền quản lý User!")

    users = load_users()
    uid = request.user_id.strip().upper()

    if uid in users:
        users[uid]["name"] = request.name
        users[uid]["role"] = request.role
        users[uid]["is_active"] = request.is_active
        if request.password and request.password.strip():
            users[uid]["password_hash"] = pwd_context.hash(request.password.strip())
    else:
        if not request.password or not request.password.strip():
            raise HTTPException(status_code=400, detail="Vui lòng nhập mật khẩu cho nhân viên mới!")
        users[uid] = {
            "name": request.name,
            "role": request.role,
            "password_hash": pwd_context.hash(request.password.strip()),
            "is_active": request.is_active
        }

    save_users(users)
    return {"status": "success", "message": f"Đã lưu thông tin nhân viên '{uid}' thành công!"}


# ---------------------------------------------------------
# 6. API QUẢN LÝ TASK DASHBOARD
# ---------------------------------------------------------
@app.get("/api/tasks")
async def get_tasks(user_role: str = "all", user_id: str = "GUEST"):
    tasks = load_tasks()
    if user_role == "admin":
        return {"tasks": tasks}

    filtered = [
        t for t in tasks 
        if t.get("department") == "all" 
        or t.get("department") == user_role 
        or t.get("assignee_id") == user_id
    ]
    return {"tasks": filtered}


@app.post("/api/tasks/manage")
async def manage_task(request: TaskRequest):
    if request.user_role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ Admin mới có quyền tạo và giao việc!")

    tasks = load_tasks()
    task_id = request.id if request.id else f"TASK{len(tasks) + 1:03d}"

    found = False
    for t in tasks:
        if t["id"] == task_id:
            t["title"] = request.title
            t["description"] = request.description
            t["department"] = request.department
            t["assignee_id"] = request.assignee_id
            t["assignee_name"] = request.assignee_name
            t["priority"] = request.priority
            t["status"] = request.status
            t["deadline"] = request.deadline
            found = True
            break

    if not found:
        new_task = request.dict()
        new_task["id"] = task_id
        new_task["created_at"] = "2026-10-15"
        tasks.append(new_task)

    save_tasks(tasks)
    return {"status": "success", "message": f"Đã giao công việc '{task_id}' thành công!"}


@app.post("/api/tasks/update-status")
async def update_task_status(request: UpdateTaskStatusRequest):
    tasks = load_tasks()
    found = False

    for t in tasks:
        if t["id"] == request.task_id:
            t["status"] = request.status
            found = True
            break

    if not found:
        raise HTTPException(status_code=404, detail="Không tìm thấy mã công việc!")

    save_tasks(tasks)
    return {"status": "success", "message": "Đã cập nhật tiến độ công việc thành công!"}


@app.delete("/api/tasks/{task_id}")
async def delete_task(task_id: str, admin_role: str = "guest"):
    if admin_role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ Admin mới có quyền xóa công việc!")

    tasks = load_tasks()
    new_tasks = [t for t in tasks if t["id"] != task_id]

    if len(new_tasks) == len(tasks):
        raise HTTPException(status_code=404, detail="Không tìm thấy công việc!")

    save_tasks(new_tasks)
    return {"status": "success", "message": f"Đã xóa công việc '{task_id}' khỏi hệ thống!"}


# ---------------------------------------------------------
# 7. API QUẢN LÝ LỊCH CUỘC HỌP & XUẤT FILE WORD
# ---------------------------------------------------------
@app.get("/api/meetings")
async def get_meetings(month: Optional[str] = None, year: Optional[str] = None):
    meetings = load_meetings()
    if month and year:
        target_prefix = f"{year}-{int(month):02d}"
        filtered = [m for m in meetings if m.get("date", "").startswith(target_prefix)]
        return {"meetings": filtered}

    return {"meetings": meetings}


@app.post("/api/meetings/manage")
async def manage_meeting(request: MeetingRequest):
    meetings = load_meetings()
    mtg_id = request.id if request.id else f"MTG{len(meetings) + 1:03d}"

    existing_mtg = next((m for m in meetings if m["id"] == mtg_id), None)

    if existing_mtg:
        is_admin = request.user_role == "admin"
        is_secretary = existing_mtg.get("secretary") == request.user_id
        if not (is_admin or is_secretary):
            raise HTTPException(
                status_code=403, 
                detail="Chỉ Admin hoặc Thư ký được phân công của cuộc họp này mới có quyền cập nhật tóm tắt!"
            )

    found = False
    for m in meetings:
        if m["id"] == mtg_id:
            m["title"] = request.title
            m["date"] = request.date
            m["start_time"] = request.start_time
            m["end_time"] = request.end_time
            m["location"] = request.location
            m["lead"] = request.lead
            m["secretary"] = request.secretary
            m["secretary_name"] = request.secretary_name
            m["summary"] = request.summary
            m["attendees"] = [a.dict() for a in request.attendees]
            found = True
            break

    if not found:
        new_mtg = request.dict()
        new_mtg["id"] = mtg_id
        if not new_mtg["attendees"]:
            contacts = load_contacts()
            new_mtg["attendees"] = [
                {"user_id": c["user_id"], "name": c["name"], "status": "present", "reason": ""}
                for c in contacts
            ]
        meetings.append(new_mtg)

    save_meetings(meetings)
    return {"status": "success", "message": f"Đã lưu thành công thông tin cuộc họp '{mtg_id}'!"}


@app.get("/api/meetings/{meeting_id}/export-word")
async def export_meeting_word(meeting_id: str):
    meetings = load_meetings()
    mtg = next((m for m in meetings if m["id"] == meeting_id), None)

    if not mtg:
        raise HTTPException(status_code=404, detail="Không tìm thấy cuộc họp!")

    doc = Document()

    title_p = doc.add_paragraph()
    title_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    title_run = title_p.add_run("BIÊN BẢN CUỘC HỌP NỘI BỘ")
    title_run.bold = True
    title_run.font.size = Pt(18)
    title_run.font.color.rgb = RGBColor(31, 78, 121)

    sub_p = doc.add_paragraph()
    sub_p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    sub_run = sub_p.add_run(f"Chủ đề: {mtg['title']}\n")
    sub_run.font.size = Pt(13)
    sub_run.italic = True

    doc.add_paragraph()

    doc.add_heading("I. THÔNG TIN CHUNG", level=1)
    p_info = doc.add_paragraph()
    p_info.add_run("• Mã cuộc họp: ").bold = True
    p_info.add_run(f"{mtg['id']}\n")
    p_info.add_run("• Thời gian: ").bold = True
    p_info.add_run(f"{mtg['start_time']} - {mtg['end_time']} ngày {mtg['date']}\n")
    p_info.add_run("• Địa điểm: ").bold = True
    p_info.add_run(f"{mtg['location']}\n")
    p_info.add_run("• Người chủ trì: ").bold = True
    p_info.add_run(f"{mtg.get('lead', 'Chưa chọn')}\n")
    p_info.add_run("• Thư ký biên bản: ").bold = True
    p_info.add_run(f"{mtg.get('secretary_name', mtg['secretary'])}\n")

    doc.add_heading("II. DANH SÁCH THAM DỰ & VẮNG MẶT", level=1)
    table = doc.add_table(rows=1, cols=4)
    table.style = 'Table Grid'
    hdr_cells = table.rows[0].cells
    hdr_cells[0].text = 'Mã NV'
    hdr_cells[1].text = 'Họ và Tên'
    hdr_cells[2].text = 'Trạng thái'
    hdr_cells[3].text = 'Lý do vắng (nếu có)'

    for att in mtg.get("attendees", []):
        row_cells = table.add_row().cells
        row_cells[0].text = att["user_id"]
        row_cells[1].text = att["name"]
        row_cells[2].text = "Có mặt" if att["status"] == "present" else "Vắng mặt"
        row_cells[3].text = att["reason"] if att["status"] == "absent" else "-"

    doc.add_paragraph()

    doc.add_heading("III. NỘI DUNG TÓM TẮT & KẾT LUẬN CUỘC HỌP", level=1)
    doc.add_paragraph(mtg.get("summary", "Chưa có tóm tắt nội dung."))

    doc.add_paragraph("\n\n")
    p_sign = doc.add_paragraph()
    p_sign.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    p_sign.add_run("THƯ KÝ CUỘC HỌP\n").bold = True
    p_sign.add_run("(Ký và ghi rõ họ tên)\n\n\n").italic = True
    p_sign.add_run(f"{mtg.get('secretary_name', 'Nguyễn Văn A')}")

    file_stream = io.BytesIO()
    doc.save(file_stream)
    file_stream.seek(0)

    filename = f"Bien_Ban_Hop_{mtg['id']}.docx"

    return StreamingResponse(
        file_stream,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


# ---------------------------------------------------------
# 8. API DANH BẠ EMAIL (CONTACTS)
# ---------------------------------------------------------
@app.get("/api/contacts")
async def get_contacts():
    return {"contacts": load_contacts()}


@app.post("/api/contacts/manage")
async def manage_contact(request: ContactRequest):
    if request.admin_role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ Admin mới có quyền cập nhật danh bạ email!")

    contacts = load_contacts()
    uid = request.user_id.strip().upper()

    found = False
    for c in contacts:
        if c["user_id"] == uid:
            c["name"] = request.name
            c["email"] = request.email
            c["department"] = request.department
            c["position"] = request.position
            found = True
            break

    if not found:
        contacts.append({
            "user_id": uid,
            "name": request.name,
            "email": request.email,
            "department": request.department,
            "position": request.position
        })

    save_contacts(contacts)
    return {"status": "success", "message": f"Đã lưu thông tin contact cho nhân viên '{uid}'!"}


@app.delete("/api/contacts/{user_id}")
async def delete_contact(user_id: str, admin_role: str = "guest"):
    if admin_role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ Admin mới có quyền xóa contact!")

    contacts = load_contacts()
    new_contacts = [c for c in contacts if c["user_id"] != user_id.upper()]

    if len(new_contacts) == len(contacts):
        raise HTTPException(status_code=404, detail="Không tìm thấy Mã nhân viên này trong danh bạ!")

    save_contacts(new_contacts)
    return {"status": "success", "message": f"Đã xóa nhân viên '{user_id}' khỏi danh bạ email!"}


# ---------------------------------------------------------
# 9. API CHAT RAG
# ---------------------------------------------------------
@app.post("/api/chat")
async def chat_endpoint(request: ChatRequest):
    try:
        user_query = request.messages[-1].content
        user_role = request.user_role
        lang = request.language

        where_filter = None
        if user_role != "admin":
            where_filter = {"$or": [{"access": "all"}, {"access": user_role}]}

        query_vector = embeddings.embed_query(user_query)

        results = collection.query(
            query_embeddings=[query_vector],
            n_results=3,
            where=where_filter
        )

        context_chunks = []
        citations = []

        if results and results.get("documents") and len(results["documents"]) > 0 and results["documents"][0]:
            docs = results["documents"][0]
            raw_metas = results["metadatas"][0] if (results.get("metadatas") and results["metadatas"][0]) else [{}] * len(docs)

            for doc, meta in zip(docs, raw_metas):
                context_chunks.append(doc)
                safe_meta = meta if isinstance(meta, dict) else {}
                citations.append({
                    "file": safe_meta.get("file_name", "Unknown_Doc.pdf"),
                    "page": safe_meta.get("page", 1),
                    "access": safe_meta.get("access", "all"),
                    "allow_download": safe_meta.get("allow_download", "role_based")
                })

        if not context_chunks:
            fallback_message = (
                "Hệ thống hiện chưa có dữ liệu hoặc tài liệu nội bộ liên quan đến nội dung bạn vừa hỏi. "
                "Vui lòng liên hệ quản trị viên để cập nhật thêm thông tin."
                if lang == "vi" else
                "Currently, there is no internal data or documentation available for this query. "
                "Please contact the administrator to update information."
            )
            return {
                "response": fallback_message,
                "citations": []
            }

        context_str = "\n---\n".join(context_chunks)

        if lang == "en":
            system_prompt = (
                f"You are CorpAI, an enterprise internal AI assistant.\n"
                f"User Role: {user_role.upper()}.\n\n"
                f"CONTEXT FROM INTERNAL DATABASE:\n{context_str}\n\n"
                f"STRICT INSTRUCTIONS:\n"
                f"1. Answer the query strictly based ONLY on the provided context above.\n"
                f"2. Do NOT use external knowledge or fabricate any information.\n"
                f"3. If the context does not contain enough information to answer the query, "
                f"clearly state: 'The internal database does not contain detailed information regarding this topic.'"
            )
        else:
            system_prompt = (
                f"Bạn là CorpAI, trợ lý AI nội bộ của doanh nghiệp.\n"
                f"Quyền hạn người dùng hiện tại: {user_role.upper()}.\n\n"
                f"DỮ LIỆU TRA CỨU TỪ HỆ THỐNG:\n{context_str}\n\n"
                f"RÀNG BUỘC TUYỆT ĐỐI:\n"
                f"1. Chỉ trả lời dựa TRỰC TIẾP trên dữ liệu được cung cấp ở trên.\n"
                f"2. KHÔNG tự suy đoán, KHÔNG bịa thông tin, KHÔNG dùng kiến thức ngoài tài liệu.\n"
                f"3. Nếu thông tin không có hoặc không đủ trong dữ liệu tra cứu, hãy trả lời chính xác: "
                f"'Dữ liệu nội bộ hiện tại chưa đề cập chi tiết đến vấn đề này.'"
            )

        full_prompt = f"{system_prompt}\n\nUser: {user_query}\nAssistant:"
        response_text = llm.invoke(full_prompt)

        return {
            "response": response_text,
            "citations": citations
        }

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Internal Server Error: {str(e)}")


# ---------------------------------------------------------
# 10. API UPLOAD, METADATA, DOWNLOAD & DELETE DOCUMENT
# ---------------------------------------------------------
@app.post("/api/documents/update-meta")
async def update_document_meta(request: UpdateDocumentMetaRequest):
    if request.admin_role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ Admin mới có quyền chỉnh sửa tài liệu!")

    target_filename = request.filename.strip()

    try:
        results = collection.get(where={"file_name": target_filename})
        
        if results and results.get("ids") and len(results["ids"]) > 0:
            updated_metadatas = []
            for meta in results["metadatas"]:
                new_meta = dict(meta) if meta else {}
                new_meta["category_tag"] = request.category_tag
                new_meta["access"] = request.access_role
                new_meta["allow_download"] = request.allow_download or "role_based"
                updated_metadatas.append(new_meta)

            collection.update(
                ids=results["ids"],
                metadatas=updated_metadatas
            )

        return {
            "status": "success", 
            "message": f"Đã cập nhật nhãn '{request.category_tag}', quyền Chat '{request.access_role.upper()}' và quyền Download '{request.allow_download}' cho file {target_filename}"
        }
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Lỗi khi cập nhật Metadata: {str(e)}")


@app.post("/api/admin/upload-document")
async def upload_document(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        filename = file.filename.lower()
        full_text = ""

        # Xử lý file Excel (.xlsx, .xls)
        if filename.endswith(".xlsx") or filename.endswith(".xls"):
            # Đọc tất cả các sheet trong file Excel
            excel_file = pd.read_excel(io.BytesIO(contents), sheet_name=None)

            sheets_text = []
            for sheet_name, df in excel_file.items():
                # Bỏ qua sheet rỗng
                if df.empty:
                    continue

                # Chuyển dữ liệu từng sheet thành định dạng bảng Markdown để LLM / Vector DB dễ hiểu cấu trúc
                sheet_md = df.to_markdown(index=False)
                sheets_text.append(f"--- Sheet: {sheet_name} ---\n{sheet_md}")

            full_text = "\n\n".join(sheets_text)

        elif filename.endswith(".docx"):
            # Logic đọc .docx với python-docx...
            pass

        else:
            raise HTTPException(
                status_code=400, detail="Định dạng file không được hỗ trợ"
            )

        if not full_text.strip():
            raise HTTPException(
                status_code=400,
                detail="File không chứa dữ liệu hoặc nội dung rỗng",
            )

        # Tiến hành Chunking & Vectorizing nội dung full_text vào Qdrant...
        return {
            "status": "success",
            "filename": file.filename,
            "text_length": len(full_text),
        }

    except Exception as e:
        raise HTTPException(
            status_code=500, detail=f"Lỗi xử lý file Excel: {str(e)}"
        )

@app.post("/api/upload")
async def upload_document(
    file: UploadFile = File(...),
    access_role: str = Form("all"),
    allow_download: str = Form("role_based"), # "role_based" | "all" | "admin_only"
    category_tag: str = Form("Nội bộ")
):
    try:
        filename = os.path.basename(file.filename or "")
        if not filename:
            raise HTTPException(status_code=400, detail="Tên tài liệu không hợp lệ")

        extension = filename.lower().rsplit(".", 1)[-1] if "." in filename else ""
        if extension not in {"pdf", "docx", "xls", "xlsx"}:
            raise HTTPException(
                status_code=400,
                detail="Backend hiện chỉ hỗ trợ tài liệu PDF, DOCX và Excel.",
            )

        file_path = os.path.join(UPLOAD_DIR, filename)
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        if extension == "pdf":
            documents = PyPDFLoader(file_path).load()
        elif extension == "docx":
            source = Document(file_path)
            text_parts = []
            for paragraph in source.paragraphs:
                if paragraph.text.strip():
                    text_parts.append(paragraph.text.strip())
            for table in source.tables:
                for row in table.rows:
                    text_parts.append(" | ".join(cell.text.strip() for cell in row.cells))

            from langchain_core.documents import Document as LangChainDocument
            documents = [LangChainDocument(page_content="\n".join(text_parts), metadata={"source": file_path})]
        else:
            from langchain_core.documents import Document as LangChainDocument

            sheets = pd.read_excel(file_path, sheet_name=None)
            documents = []
            for sheet_name, dataframe in sheets.items():
                if dataframe.empty:
                    continue
                dataframe = dataframe.fillna("")
                try:
                    sheet_text = dataframe.to_markdown(index=False)
                except ImportError:
                    sheet_text = dataframe.to_csv(sep="\t", index=False)
                documents.append(LangChainDocument(
                    page_content=f"Sheet: {sheet_name}\n{sheet_text}",
                    metadata={"source": file_path, "sheet": sheet_name},
                ))

        if not documents:
            return {"status": "error", "message": "File rỗng hoặc không thể đọc nội dung!"}

        text_splitter = RecursiveCharacterTextSplitter(chunk_size=500, chunk_overlap=50)
        chunks = text_splitter.split_documents(documents)

        ids = []
        documents_text = []
        metadatas = []

        for idx, chunk in enumerate(chunks):
            chunk_id = f"{filename}_chunk_{idx}"
            page_num = chunk.metadata.get("page", 0) + 1

            ids.append(chunk_id)
            documents_text.append(chunk.page_content)
            metadatas.append({
                "file_name": filename,
                "page": page_num,
                "access": access_role,
                "allow_download": allow_download,
                "category_tag": category_tag
            })

        vectors = embeddings.embed_documents(documents_text)

        collection.add(
            ids=ids,
            embeddings=vectors,
            documents=documents_text,
            metadatas=metadatas
        )

        return {
            "status": "success",
            "message": f"Đã nạp thành công tài liệu '{filename}'!",
            "total_chunks": len(chunks)
        }

    except HTTPException:
        raise
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Lỗi xử lý file: {str(e)}")


@app.get("/api/documents")
async def get_documents():
    try:
        docs = []
        if os.path.exists(UPLOAD_DIR):
            files = os.listdir(UPLOAD_DIR)
            for idx, file_name in enumerate(files):
                file_path = os.path.join(UPLOAD_DIR, file_name)
                file_size = os.path.getsize(file_path)
                file_size_mb = f"{round(file_size / (1024 * 1024), 2)} MB" if file_size >= 1024*1024 else f"{round(file_size / 1024, 1)} KB"
                
                doc_tag = "Nội bộ"
                doc_access = "all"
                doc_allow_download = "role_based"

                try:
                    res = collection.get(where={"file_name": file_name}, limit=1)
                    if res and res.get("metadatas") and res["metadatas"]:
                        doc_tag = res["metadatas"][0].get("category_tag", "Nội bộ")
                        doc_access = res["metadatas"][0].get("access", "all")
                        doc_allow_download = res["metadatas"][0].get("allow_download", "role_based")
                except Exception:
                    pass

                docs.append({
                    "id": f"uploaded_{idx}",
                    "name": file_name,
                    "type": "PDF" if file_name.lower().endswith(".pdf") else "DOC",
                    "size": file_size_mb,
                    "uploadedBy": "System Admin",
                    "date": "2026-10-15",
                    "access": doc_access,
                    "allow_download": doc_allow_download,
                    "tag": doc_tag,
                    "chunks": "VectorDB",
                    "status": "Ready"
                })
        return {"documents": docs}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/download/{filename}")
async def download_file(filename: str, user_role: Optional[str] = "guest"):
    doc_access = "all"
    allow_download = "role_based"

    try:
        res = collection.get(where={"file_name": filename}, limit=1)
        if res and res.get("metadatas") and res["metadatas"]:
            doc_access = res["metadatas"][0].get("access", "all")
            allow_download = res["metadatas"][0].get("allow_download", "role_based")
    except Exception:
        pass

    # XÁC THỰC QUYỀN TẢI FILE GỐC
    can_download = (
        user_role == "admin" or
        allow_download == "all" or
        (allow_download == "role_based" and (doc_access == "all" or doc_access == user_role))
    )

    if not can_download:
        raise HTTPException(
            status_code=403, 
            detail="Cảnh báo bảo mật: Bạn không có quyền tải file gốc của tài liệu này! Vui lòng liên hệ Admin."
        )

    file_path = os.path.join(UPLOAD_DIR, filename)
    if os.path.exists(file_path):
        return FileResponse(
            path=file_path, 
            filename=filename, 
            media_type='application/pdf'
        )
    
    raise HTTPException(status_code=404, detail=f"Không tìm thấy file '{filename}' trên máy chủ!")


@app.delete("/api/documents/{filename}")
async def delete_document(filename: str, admin_role: str = "admin"):
    if admin_role != "admin":
        raise HTTPException(status_code=403, detail="Chỉ Admin mới có quyền gỡ tài liệu khỏi hệ thống!")

    try:
        # 1. Xóa Vector Chunks trong ChromaDB
        try:
            results = collection.get(where={"file_name": filename})
            if results and results.get("ids") and len(results["ids"]) > 0:
                collection.delete(ids=results["ids"])
        except Exception as e:
            print(f"Lỗi khi xóa vector chunks từ ChromaDB: {e}")

        # 2. Xóa Vector Chunks trên Qdrant Cloud (nếu có kết nối)
        try:
            client = globals().get('qdrant_client')
            if client is not None:
                from qdrant_client.http import models as qdrant_models
                client.delete(
                    collection_name=COLLECTION_NAME,
                    points_selector=qdrant_models.FilterSelector(
                        filter=qdrant_models.Filter(
                            must=[
                                qdrant_models.FieldCondition(
                                    key="file_name",  # Đồng bộ tên field metadata với ChromaDB
                                    match=qdrant_models.MatchValue(value=filename)
                                )
                            ]
                        )
                    )
                )
        except Exception as e:
            print(f"Lỗi khi xóa vector chunks từ Qdrant: {e}")

        # 3. Xóa file vật lý trong thư mục uploaded_docs/
        file_path = os.path.join(UPLOAD_DIR, filename)
        if os.path.exists(file_path):
            os.remove(file_path)

        # 4. Cập nhật và xóa khỏi file metadata JSON
        docs_meta = load_json(DOCS_META_FILE, [])
        docs_meta = [d for d in docs_meta if d.get("name") != filename]
        save_json(DOCS_META_FILE, docs_meta)

        return {"message": f"Đã gỡ bỏ tài liệu '{filename}' và xóa toàn bộ Vector Chunks liên quan thành công!"}

    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Lỗi khi gỡ tài liệu: {str(e)}")

# --- 1. SETTINGS BRANDING API ---
SETTINGS_FILE = "data/settings.json"

def normalize_branding_image_url(url: str) -> str:
    if not isinstance(url, str):
        return ""

    url = url.strip()
    parsed = urlparse(url)
    if parsed.netloc.lower() in {"commons.wikimedia.org", "www.commons.wikimedia.org"}:
        match = parsed.path.lower().startswith("/wiki/file:")
        if match:
            filename = parsed.path[len("/wiki/file:"):]
            if filename:
                return f"https://commons.wikimedia.org/wiki/Special:Redirect/file/{quote(filename)}"
    return url

def normalize_branding_color(color: str, fallback: str) -> str:
    if isinstance(color, str):
        color = color.strip()
        if re.fullmatch(r"#[0-9a-fA-F]{6}", color):
            return color.lower()
    return fallback

def load_settings():
    if os.path.exists(SETTINGS_FILE):
        with open(SETTINGS_FILE, "r", encoding="utf-8") as f:
            settings = json.load(f)
        settings["logo_url"] = normalize_branding_image_url(settings.get("logo_url", ""))
        settings["bg_watermark_url"] = normalize_branding_image_url(settings.get("bg_watermark_url", ""))
        settings["left_sidebar_color"] = normalize_branding_color(settings.get("left_sidebar_color"), "#0f172a")
        settings["right_sidebar_color"] = normalize_branding_color(settings.get("right_sidebar_color"), "#ffffff")
        return settings
    return {
        "logo_url": "", 
        "bg_watermark_url": "",
        "company_name": "CorpAI Hub",
        "left_sidebar_color": "#0f172a",
        "right_sidebar_color": "#ffffff"
    }

def save_settings(data):
    data["logo_url"] = normalize_branding_image_url(data.get("logo_url", ""))
    data["bg_watermark_url"] = normalize_branding_image_url(data.get("bg_watermark_url", ""))
    data["left_sidebar_color"] = normalize_branding_color(data.get("left_sidebar_color"), "#0f172a")
    data["right_sidebar_color"] = normalize_branding_color(data.get("right_sidebar_color"), "#ffffff")
    os.makedirs("data", exist_ok=True)
    with open(SETTINGS_FILE, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

@app.get("/api/admin/branding")
def get_branding():
    return load_settings()

@app.post("/api/admin/branding")
def update_branding(data: dict):
    save_settings(data)
    return {"status": "success", "settings": data}

class BrandSettingsSchema(BaseModel):
    company_name: str = "CorpAI Hub"
    logo_url: str = ""
    watermark_url: str = ""
    sidebar_left_color: str = "#0f172a"
    sidebar_right_color: str = "#ffffff"

def brand_settings_alias(settings: dict) -> dict:
    return {
        "company_name": settings.get("company_name", "CorpAI Hub"),
        "logo_url": normalize_branding_image_url(settings.get("logo_url", "")),
        "watermark_url": normalize_branding_image_url(settings.get("bg_watermark_url", "")),
        "sidebar_left_color": normalize_branding_color(settings.get("left_sidebar_color"), "#0f172a"),
        "sidebar_right_color": normalize_branding_color(settings.get("right_sidebar_color"), "#ffffff"),
    }

@app.get("/api/admin/brand-settings")
def get_brand_settings():
    return brand_settings_alias(load_settings())

@app.post("/api/admin/brand-settings")
def save_brand_settings(settings: BrandSettingsSchema):
    try:
        current_settings = load_settings()
        branding_settings = settings.dict()
        current_settings.update({
            "company_name": branding_settings["company_name"],
            "logo_url": branding_settings["logo_url"],
            "bg_watermark_url": branding_settings["watermark_url"],
            "left_sidebar_color": branding_settings["sidebar_left_color"],
            "right_sidebar_color": branding_settings["sidebar_right_color"],
        })
        save_settings(current_settings)
        return {
            "status": "success",
            "message": "Đã lưu cấu hình thương hiệu vĩnh viễn!",
            "settings": brand_settings_alias(current_settings),
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Lỗi khi lưu file: {str(e)}")

@app.post("/api/admin/upload-branding-asset")
async def upload_branding_asset(file: UploadFile = File(...)):
    """Upload chung cho logo và watermark branding."""
    filename = (file.filename or "").strip()
    if "." not in filename:
        raise HTTPException(status_code=400, detail="Tệp không có phần mở rộng")

    ext = filename.rsplit(".", 1)[-1].lower()
    if ext not in {"png", "jpg", "jpeg", "webp", "gif", "svg"}:
        raise HTTPException(status_code=400, detail="Định dạng ảnh không được hỗ trợ")

    stored_filename = f"brand_{uuid.uuid4().hex[:8]}.{ext}"
    file_path = os.path.join(BRANDING_UPLOAD_DIR, stored_filename)

    with open(file_path, "wb") as buffer:
        buffer.write(await file.read())

    return {"url": f"/static/{stored_filename}"}

# --- 2. NOTIFICATIONS BY ROLE API ---
@app.get("/api/notifications")
def get_notifications(user_id: str, role: str):
    # Lấy danh sách task, meetings, docs mới
    users = load_users()
    tasks = load_tasks() # hàm đọc tasks.json
    meetings = load_meetings() # hàm đọc meetings.json
    
    # Lọc công việc liên quan tới Role/User
    unread_tasks = [
        t for t in tasks 
        if (role == 'admin' or t.get('department') == role or t.get('assignee_id') == user_id)
        and t.get('is_new', True)
    ]
    
    unread_meetings = [
        m for m in meetings 
        if (role == 'admin' or any(a.get('user_id') == user_id for a in m.get('attendees', [])))
        and m.get('is_new', True)
    ]
    
    return {
        "has_task_unread": len(unread_tasks) > 0,
        "has_meeting_unread": len(unread_meetings) > 0,
        "has_doc_unread": False, # Có thể mở rộng kiểm tra vector DB / uploaded_docs
        "task_count": len(unread_tasks),
        "meeting_count": len(unread_meetings)
    }
# ---------------------------------------------------------
# 11. CHẠY SERVER UVICORN
# ---------------------------------------------------------
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)