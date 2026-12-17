import React, { useState, useEffect, useRef } from 'react';
import { 
  MessageSquare, Database, Upload, Shield, User, Settings, 
  Plus, Send, FileText, Search, Bot, Lock, Menu, X, Download, 
  ChevronDown, Globe, Server, HardDrive, UserPlus, Users, 
  LogOut, Mail, Building, Trash2, CheckCircle, AlertCircle,
  Calendar as CalendarIcon, Clock, CheckSquare, Edit3, CheckCircle2, AlertTriangle
} from 'lucide-react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const normalizeBrandingImageUrl = (url = '') => {
  if (!url) return '';

  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'commons.wikimedia.org' && parsed.pathname.toLowerCase().startsWith('/wiki/file:')) {
      const filename = parsed.pathname.slice('/wiki/file:'.length);
      if (filename) {
        return `https://commons.wikimedia.org/wiki/Special:Redirect/file/${encodeURIComponent(filename)}`;
      }
    }
  } catch {
    if (url.startsWith('/static/')) {
      return `${API_BASE_URL}${url}`;
    }
    return url;
  }

  return url;
};

const ROLES = [
  { id: 'admin', labelVi: 'Quản trị viên', labelEn: 'Administrator', icon: Shield, color: 'text-indigo-400' },
  { id: 'hr', labelVi: 'Nhân sự (HR)', labelEn: 'HR Dept', icon: User, color: 'text-emerald-400' },
  { id: 'it', labelVi: 'Kỹ thuật (IT)', labelEn: 'IT Dept', icon: User, color: 'text-blue-400' },
  { id: 'sales', labelVi: 'Kinh doanh', labelEn: 'Sales', icon: User, color: 'text-amber-400' }
];

const CATEGORY_TAGS = [
  'Nội bộ',
  'Chính sách',
  'Quy trình',
  'Bảo mật',
  'Dự án'
];

const TRANSLATIONS = {
  vi: {
    appTitle: 'CorpAI Hub',
    subTitle: 'Hệ thống Trợ lý AI & Tri thức Nội bộ Doanh nghiệp',
    loginTitle: 'Đăng nhập Hệ thống',
    userIdLabel: 'Mã Nhân viên (User ID)',
    passwordLabel: 'Mật khẩu',
    loginBtn: 'Đăng nhập Hệ thống',
    ssoFooter: 'Xác thực an toàn nội bộ (Enterprise SSO)',
    newChat: 'Chat Mới',
    database: 'Cơ sở dữ liệu',
    userMgmt: 'Quản lý Nhân viên',
    contacts: 'Danh bạ Email',
    adminContacts: 'Giám sát Email (Admin)',
    brandingSettings: 'Cài đặt Thương hiệu',
    meetings: 'Lịch Cuộc họp',
    tasks: 'Quản lý Công việc',
    chatHistory: 'Lịch sử trò chuyện',
    logout: 'Đăng xuất',
    uploadBtn: 'Upload Tài liệu',
    placeholder: 'Hỏi AI nội bộ (Nhấn Enter để gửi)...',
    securityFooter: 'Hệ thống mã hóa dữ liệu đầu-cuối. Cam kết Zero Data Retention (Không dùng dữ liệu để train AI).',
    airGapped: 'Local Mode: Air-Gapped',
    download: 'Tải file gốc',
    thinking: 'Đang xử lý dữ liệu...',
    page: 'Trang',
    docTableTitle: 'Quản lý Tri thức Vector DB',
    userTableTitle: 'Danh sách Tài khoản & Phân quyền User ID',
    searchPlaceholder: 'Tìm kiếm tài liệu...',
    colName: 'Tên tài liệu',
    colType: 'Định dạng / Size',
    colTag: 'Nhãn Nội dung',
    colDate: 'Ngày lập chỉ mục',
    colAccess: 'Phân quyền (RBAC)',
    colStatus: 'Trạng thái Vector',
    colAction: 'Thao tác',
    statTotal: 'Tổng số tài liệu',
    statIndexed: 'Đã Vectorize',
    statStorage: 'Dung lượng Vector DB',
    
    // TASK DASHBOARD
    taskTitle: 'Task Management Dashboard (Phân công & Tiến độ)',
    btnNewTask: '+ Phân công công việc mới',
    statTotalTasks: 'Tổng công việc',
    statInProgress: 'Đang thực hiện',
    statCompleted: 'Đã hoàn thành',
    statTodo: 'Chưa bắt đầu',
    filterDept: 'Lọc theo Phòng ban:',
    allDepts: 'Tất cả',
    taskAssignee: 'Người thực hiện:',
    taskTeam: 'Team phụ trách:',
    taskDeadline: 'Hạn chót (Deadline):',
    modalTaskTitle: 'Phân công Công việc Mới (Admin)',
    taskNameInput: 'Tên công việc',
    taskDescInput: 'Mô tả chi tiết công việc',
    taskDeptInput: 'Gán cho Team / Phòng ban',
    taskPriorityInput: 'Mức độ ưu tiên',
    taskAssigneeNameInput: 'Tên Người thực hiện',
    btnConfirmTask: 'Tạo & Phân công Công việc',
    
    // MEETINGS & CALENDAR
    meetingTitle: 'Quản lý Lịch Cuộc họp Doanh nghiệp',
    btnNewMeeting: 'Lên lịch cuộc họp mới',
    prevMonth: '◄ Tháng trước',
    today: 'Hôm nay',
    nextMonth: 'Tháng sau ►',
    mtgSavedCount: 'cuộc họp lưu trên CSDL',
    dayMon: 'Thứ 2', dayTue: 'Thứ 3', dayWed: 'Thứ 4', dayThu: 'Thứ 5', dayFri: 'Thứ 6', daySat: 'Thứ 7', daySun: 'CN',
    modalMeetingTitle: 'Lên Lịch Cuộc họp Mới',
    mtgTitleInput: 'Tiêu đề cuộc họp',
    mtgDateInput: 'Ngày diễn ra',
    mtgLocationInput: 'Địa điểm / Phòng họp',
    mtgStartInput: 'Giờ bắt đầu',
    mtgEndInput: 'Giờ kết thúc',
    mtgLeadInput: 'Người chủ trì (Lead)',
    mtgSecretaryInput: 'Thư ký biên bản',
    btnConfirmMeeting: 'Xác nhận Lên lịch Cuộc họp',
    trackingTitle: 'Bảng Điểm danh Nhân viên (Tích ô để chuyển trạng thái)',
    presentCount: 'Có mặt:',
    absentCount: 'Vắng mặt:',
    colAttendance: 'Tích điểm danh',
    colUserId: 'Mã NV',
    colFullName: 'Họ và Tên Nhân viên',
    colStatusPresent: 'Trạng thái',
    colAbsentReason: 'Lý do vắng mặt (nếu có)',
    mtgSummaryTitle: 'Tóm tắt Nội dung & Kết luận cuộc họp (Do Thư ký ghi nhận)',
    btnExportWord: 'Xuất Biên bản cuộc họp (.docx)',
    btnSaveAllTracking: 'Lưu Tất Cả Thông Tin',
    btnSavingTracking: 'Đang lưu CSDL...',

    // CONTACTS & EMAIL
    contactsTitle: 'Danh bạ Email Nội bộ Doanh nghiệp',
    adminContactsTitle: 'Trang Giám sát & Quản trị Email Hệ thống',
    searchContactPlaceholder: 'Tra cứu theo Tên, Email, Mã NV hoặc Phòng ban...',
    colEmail: 'Địa chỉ Email',
    colDepartment: 'Phòng ban',
    colPosition: 'Chức vụ'
  },
  en: {
    appTitle: 'CorpAI Hub',
    subTitle: 'Enterprise AI Assistant & Internal Knowledge System',
    loginTitle: 'System Login',
    userIdLabel: 'Employee ID (User ID)',
    passwordLabel: 'Password',
    loginBtn: 'Log In System',
    ssoFooter: 'Secure Internal SSO Authentication',
    newChat: 'New Chat',
    database: 'Knowledge Base',
    userMgmt: 'User Management',
    contacts: 'Email Contacts',
    adminContacts: 'Email Oversight (Admin)',
    brandingSettings: 'Brand Settings',
    meetings: 'Meeting Calendar',
    tasks: 'Task Dashboard',
    chatHistory: 'Chat History',
    logout: 'Logout',
    uploadBtn: 'Upload Doc',
    placeholder: 'Ask Internal AI (Press Enter)...',
    securityFooter: 'End-to-end data encryption. Zero Data Retention commitment (Data is never used to train AI models).',
    airGapped: 'Local Mode: Air-Gapped',
    download: 'Original File',
    thinking: 'Processing query...',
    page: 'Page',
    docTableTitle: 'Vector DB Knowledge Management',
    userTableTitle: 'User ID Access Control List',
    searchPlaceholder: 'Search documents...',
    colName: 'Document Name',
    colType: 'Format / Size',
    colTag: 'Category Tag',
    colDate: 'Indexed Date',
    colAccess: 'Access Control',
    colStatus: 'Vector Status',
    colAction: 'Actions',
    statTotal: 'Total Documents',
    statIndexed: 'Vectorized',
    statStorage: 'Vector Storage',

    // TASK DASHBOARD
    taskTitle: 'Task Management Dashboard (Assignment & Progress)',
    btnNewTask: 'Assign New Task',
    statTotalTasks: 'Total Tasks',
    statInProgress: 'In Progress',
    statCompleted: 'Completed',
    statTodo: 'To Do',
    filterDept: 'Filter by Dept:',
    allDepts: 'All',
    taskAssignee: 'Assignee:',
    taskTeam: 'Department:',
    taskDeadline: 'Deadline:',
    modalTaskTitle: 'Assign New Task (Admin)',
    taskNameInput: 'Task Title',
    taskDescInput: 'Detailed Description',
    taskDeptInput: 'Department / Team',
    taskPriorityInput: 'Priority Level',
    taskAssigneeNameInput: 'Assignee Name',
    btnConfirmTask: 'Create & Assign Task',

    // MEETINGS & CALENDAR
    meetingTitle: 'Enterprise Meeting Calendar Management',
    btnNewMeeting: 'Schedule New Meeting',
    prevMonth: '◄ Prev Month',
    today: 'Today',
    nextMonth: 'Next Month ►',
    mtgSavedCount: 'meetings saved in DB',
    dayMon: 'Mon', dayTue: 'Tue', dayWed: 'Wed', dayThu: 'Thu', dayFri: 'Fri', daySat: 'Sat', daySun: 'Sun',
    modalMeetingTitle: 'Schedule New Meeting',
    mtgTitleInput: 'Meeting Title',
    mtgDateInput: 'Meeting Date',
    mtgLocationInput: 'Location / Room',
    mtgStartInput: 'Start Time',
    mtgEndInput: 'End Time',
    mtgLeadInput: 'Meeting Lead',
    mtgSecretaryInput: 'Secretary',
    btnConfirmMeeting: 'Confirm Meeting Schedule',
    trackingTitle: 'Employee Attendance Roster (Toggle Checkbox)',
    presentCount: 'Present:',
    absentCount: 'Absent:',
    colAttendance: 'Attendance Check',
    colUserId: 'User ID',
    colFullName: 'Full Name',
    colStatusPresent: 'Status',
    colAbsentReason: 'Reason for Absence (if any)',
    mtgSummaryTitle: 'Meeting Minutes & Summary (Logged by Secretary)',
    btnExportWord: 'Export Meeting Minutes (.docx)',
    btnSaveAllTracking: 'Save All Information',
    btnSavingTracking: 'Saving DB...',

    // CONTACTS & EMAIL
    contactsTitle: 'Enterprise Internal Email Directory',
    adminContactsTitle: 'System Email Oversight & Management',
    searchContactPlaceholder: 'Search by Name, Email, User ID or Dept...',
    colEmail: 'Official Email',
    colDepartment: 'Department',
    colPosition: 'Position'
  },
  de: {
    appTitle: 'CorpAI Hub',
    subTitle: 'KI-Assistent & Internes Wissenssystem',
    loginTitle: 'System-Anmeldung',
    userIdLabel: 'Mitarbeiter-ID (User ID)',
    passwordLabel: 'Passwort',
    loginBtn: 'Anmelden',
    ssoFooter: 'Sichere interne SSO-Authentifizierung',
    newChat: 'Neuer Chat',
    database: 'Wissensdatenbank',
    userMgmt: 'Benutzerverwaltung',
    contacts: 'E-Mail-Kontakte',
    adminContacts: 'E-Mail-Überwachung',
    brandingSettings: 'Brand-Einstellungen',
    meetings: 'Besprechungskalender',
    tasks: 'Aufgaben-Dashboard',
    chatHistory: 'Chat-Verlauf',
    logout: 'Abmelden',
    uploadBtn: 'Dokument hochladen',
    placeholder: 'Fragen Sie die interne KI (Eingabetaste)...',
    securityFooter: 'Ende-zu-Ende-Datenverschlüsselung. Zero Data Retention Verpflichtung.',
    airGapped: 'Lokaler Modus: Air-Gapped',
    download: 'Originaldatei',
    thinking: 'Datenverarbeitung...',
    page: 'Seite',
    docTableTitle: 'Vektor-DB Wissensverwaltung',
    userTableTitle: 'Benutzer-Zugriffssteuerungsliste',
    searchPlaceholder: 'Dokumente suchen...',
    colName: 'Dokumentenname',
    colType: 'Format / Größe',
    colTag: 'Kategorie-Tag',
    colDate: 'Indiziertes Datum',
    colAccess: 'Zugriffskontrolle',
    colStatus: 'Vektor-Status',
    colAction: 'Aktionen',
    statTotal: 'Gesamte Dokumente',
    statIndexed: 'Vektorisiert',
    statStorage: 'Vektor-Speicher',

    // TASK DASHBOARD
    taskTitle: 'Aufgaben-Verwaltungs-Dashboard',
    btnNewTask: '+ Neue Aufgabe zuweisen',
    statTotalTasks: 'Gesamte Aufgaben',
    statInProgress: 'In Bearbeitung',
    statCompleted: 'Abgeschlossen',
    statTodo: 'Offen',
    filterDept: 'Nach Abteilung filtern:',
    allDepts: 'Alle',
    taskAssignee: 'Zugewiesen an:',
    taskTeam: 'Team:',
    taskDeadline: 'Frist:',
    modalTaskTitle: 'Neue Aufgabe zuweisen (Admin)',
    taskNameInput: 'Aufgabenname',
    taskDescInput: 'Detaillierte Beschreibung',
    taskDeptInput: 'Abteilung',
    taskPriorityInput: 'Priorität',
    taskAssigneeNameInput: 'Name des Bearbeiters',
    btnConfirmTask: 'Aufgabe erstellen',

    // MEETINGS & CALENDAR
    meetingTitle: 'Unternehmens-Besprechungskalender',
    btnNewMeeting: 'Neues Treffen planen',
    prevMonth: '◄ Vorheriger Monat',
    today: 'Heute',
    nextMonth: 'Nächster Monat ►',
    mtgSavedCount: 'Gespeicherte Meetings',
    dayMon: 'Mo', dayTue: 'Di', dayWed: 'Mi', dayThu: 'Do', dayFri: 'Fr', daySat: 'Sa', daySun: 'So',
    modalMeetingTitle: 'Neues Treffen planen',
    mtgTitleInput: 'Titel des Treffens',
    mtgDateInput: 'Datum',
    mtgLocationInput: 'Ort / Raum',
    mtgStartInput: 'Startzeit',
    mtgEndInput: 'Endzeit',
    mtgLeadInput: 'Leiter',
    mtgSecretaryInput: 'Schriftführer',
    btnConfirmMeeting: 'Termin bestätigen',
    trackingTitle: 'Anwesenheitsliste der Mitarbeiter',
    presentCount: 'Anwesend:',
    absentCount: 'Abwesend:',
    colAttendance: 'Anwesenheit',
    colUserId: 'Benutzer-ID',
    colFullName: 'Vollständiger Name',
    colStatusPresent: 'Status',
    colAbsentReason: 'Grund für Abwesenheit',
    mtgSummaryTitle: 'Zusammenfassung & Protokoll',
    btnExportWord: 'Protokoll exportieren (.docx)',
    btnSaveAllTracking: 'Alle Daten speichern',
    btnSavingTracking: 'Speichern...',

    // CONTACTS & EMAIL
    contactsTitle: 'Internes E-Mail-Verzeichnis',
    adminContactsTitle: 'System-E-Mail-Verwaltung',
    searchContactPlaceholder: 'Suche nach Name, E-Mail, ID...',
    colEmail: 'Offizielle E-Mail',
    colDepartment: 'Abteilung',
    colPosition: 'Position'
  }
};

const initialDocuments = [
  { id: 1, name: 'So_tay_nhan_vien_2026.pdf', type: 'PDF', size: '2.4 MB', tag: 'Chính sách', date: '2026-01-15', access: 'all', allow_download: 'all', chunks: 142, status: 'Ready' },
  { id: 2, name: 'Sales_Bonus_Structure.xlsx', type: 'Excel', size: '1.1 MB', tag: 'Quy trình', date: '2026-02-10', access: 'sales', allow_download: 'role_based', chunks: 58, status: 'Ready' },
  { id: 3, name: 'IT_Security_Protocol.docx', type: 'Word', size: '850 KB', tag: 'Bảo mật', date: '2026-03-05', access: 'it', allow_download: 'role_based', chunks: 94, status: 'Ready' },
  { id: 4, name: 'Board_MA_Plan_2026.pdf', type: 'PDF', size: '5.6 MB', tag: 'Dự án', date: '2026-03-20', access: 'admin', allow_download: 'admin_only', chunks: 310, status: 'Ready' }
];

export default function InternalChatbotApp() {
  const [lang, setLang] = useState('vi'); // 'vi' | 'en' | 'de'
  const t = TRANSLATIONS[lang] || TRANSLATIONS.vi;
    // 1. Thêm State lưu cấu hình Logo, Hình nền mờ và Notifications
  const [branding, setBranding] = useState({
    logoUrl: '',
    bgWatermarkUrl: '',
    companyName: 'CorpAI Hub',
    leftSidebarColor: '#0f172a',
    rightSidebarColor: '#ffffff'
  });

  const [unreadNotifs, setUnreadNotifs] = useState({
    tasks: true,
    meetings: true,
    docs: false
  });

  // 2. Fetch cấu hình cài đặt từ Backend khi vừa mở App
  useEffect(() => {
    fetch(`${API_BASE_URL}/api/admin/brand-settings`)
      .then(res => res.json())
      .then(data => {
        if (data) {
          setBranding({
            logoUrl: normalizeBrandingImageUrl(data.logo_url || ''),
            bgWatermarkUrl: normalizeBrandingImageUrl(data.watermark_url || data.bg_watermark_url || ''),
            companyName: data.company_name || 'CorpAI Hub',
            leftSidebarColor: data.sidebar_left_color || data.left_sidebar_color || '#0f172a',
            rightSidebarColor: data.sidebar_right_color || data.right_sidebar_color || '#ffffff'
          });
        }
      })
      .catch(err => console.log("Chưa cài đặt branding custom:", err));
  }, []);

  const handleSaveBranding = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/brand-settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          logo_url: normalizeBrandingImageUrl(branding.logoUrl),
          watermark_url: normalizeBrandingImageUrl(branding.bgWatermarkUrl),
          company_name: branding.companyName,
          sidebar_left_color: branding.leftSidebarColor,
          sidebar_right_color: branding.rightSidebarColor
        })
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const saved = await response.json();
      if (saved.settings) {
        setBranding(prev => ({
          ...prev,
          logoUrl: saved.settings.logo_url || '',
          bgWatermarkUrl: saved.settings.watermark_url || saved.settings.bg_watermark_url || '',
          leftSidebarColor: saved.settings.sidebar_left_color || saved.settings.left_sidebar_color || prev.leftSidebarColor,
          rightSidebarColor: saved.settings.sidebar_right_color || saved.settings.right_sidebar_color || prev.rightSidebarColor
        }));
      }
      alert('Đã cập nhật nhận diện thương hiệu thành công!');
    } catch (err) {
      alert('Lỗi khi lưu cấu hình: ' + err.message);
    }
  };

  const handleBrandingAssetUpload = async (event, field) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/upload-branding-asset`, {
        method: 'POST',
        body: formData
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const assetUrl = normalizeBrandingImageUrl(data.url || '');
      setBranding(prev => ({
        ...prev,
        [field]: assetUrl
      }));
    } catch (err) {
      alert('Lỗi khi tải hình branding: ' + err.message);
    } finally {
      event.target.value = '';
    }
  };
   

  // STATE ĐO LƯỜNG DUNG LƯỢNG LƯU TRỮ THỰC TẾ
  const [storageInfo, setStorageInfo] = useState({
    vector_db_size: '0 B',
    uploaded_files_size: '0 B',
    total_storage_size: '0 B'
  });

  // STATE ĐĂNG NHẬP
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [userInfo, setUserInfo] = useState(null);
  const [loginUserId, setLoginUserId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  const [currentRole, setCurrentRole] = useState('hr');
  const [view, setView] = useState('chat'); // 'chat' | 'database' | 'users' | 'contacts' | 'admin-contacts' | 'meetings' | 'tasks'
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // STATE METADATA PENDING CHANGES
  const [pendingDocChanges, setPendingDocChanges] = useState({});
  const [isSavingDocs, setIsSavingDocs] = useState(false);

  // STATE MODAL UPLOAD TÀI LIỆU
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadFileObj, setUploadFileObj] = useState(null);
  const [uploadCategoryTag, setUploadCategoryTag] = useState('Nội bộ');
  const [uploadAccessRole, setUploadAccessRole] = useState('all');
  const [uploadAllowDownload, setUploadAllowDownload] = useState('role_based'); // 'role_based' | 'all' | 'admin_only'

  // STATE DANH SÁCH DỮ LIỆU
  const [documents, setDocuments] = useState(initialDocuments);
  const [userList, setUserList] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');

  // STATE CUỘC HỌP & LỊCH ĐỘNG
  const [meetings, setMeetings] = useState([]);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [summaryInput, setSummaryInput] = useState('');
  const [trackingAttendees, setTrackingAttendees] = useState([]);
  const [isSavingAllTracking, setIsSavingAllTracking] = useState(false);

  const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date(2026, 9, 1));
  const [showCreateMeetingModal, setShowCreateMeetingModal] = useState(false);
  const [newMeetingForm, setNewMeetingForm] = useState({
    title: '',
    date: '2026-10-15',
    start_time: '09:00',
    end_time: '10:30',
    location: 'Phòng Họp A - Tầng 3',
    lead: 'Quản trị viên Hệ thống',
    secretary: 'NV001',
    secretary_name: 'Nguyễn Văn A'
  });

  // STATE TASK DASHBOARD
  const [tasks, setTasks] = useState([]);
  const [showCreateTaskModal, setShowCreateTaskModal] = useState(false);
  const [taskFilterDept, setTaskFilterDept] = useState('all');
  const [newTaskForm, setNewTaskForm] = useState({
    title: '',
    description: '',
    department: 'it',
    assignee_id: 'NV002',
    assignee_name: 'Trần Thị B',
    priority: 'Trung bình',
    deadline: '2026-10-25'
  });

  // STATE FORM USER & CONTACT
  const [selectedUser, setSelectedUser] = useState({ user_id: '', name: '', role: 'hr', password: '', is_active: true });
  const [isEditingUser, setIsEditingUser] = useState(false);
  const [selectedContact, setSelectedContact] = useState({ user_id: '', name: '', email: '', department: 'Kỹ thuật (IT)', position: '' });
  const [isEditingContact, setIsEditingContact] = useState(false);

  // STATE CHAT RAG
  const [chats, setChats] = useState([
    {
      id: 'chat-1',
      title: lang === 'vi' ? 'Hỏi về ngày nghỉ phép' : 'Leave Policy Inquiry',
      messages: []
    }
  ]);
  const [activeChatId, setActiveChatId] = useState('chat-1');
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const messagesEndRef = useRef(null);
  const activeChat = chats.find(c => c.id === activeChatId) || { messages: [] };

  useEffect(() => {
    const savedUser = localStorage.getItem('corpai_user');
    if (savedUser) {
      try {
        const parsed = JSON.parse(savedUser);
        setUserInfo(parsed);
        setCurrentRole(parsed.role);
        setIsLoggedIn(true);
      } catch (e) {
        localStorage.removeItem('corpai_user');
      }
    }
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeChat.messages, isTyping]);

  // HÀM ĐỔI NGÔN NGỮ CÓ XOAY VÒNG (VI -> EN -> DE -> VI)
  const toggleLanguage = () => {
    if (lang === 'vi') setLang('en');
    else if (lang === 'en') setLang('de');
    else setLang('vi');
  };

  // HÀM ĐĂNG NHẬP
  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');

    if (!loginUserId.trim() || !loginPassword.trim()) {
      setLoginError(lang === 'vi' ? 'Vui lòng nhập đầy đủ Mã nhân viên và Mật khẩu!' : 'Please enter Employee ID and Password!');
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: loginUserId.trim(),
          password: loginPassword.trim()
        })
      });

      const data = await response.json();

      if (response.ok) {
        setUserInfo(data.user);
        setCurrentRole(data.user.role);
        setIsLoggedIn(true);
        localStorage.setItem('corpai_user', JSON.stringify(data.user));
        setLoginPassword('');
      } else {
        setLoginError(data.detail || 'Login failed!');
      }
    } catch (error) {
      setLoginError(lang === 'vi' ? 'Không thể kết nối tới Máy chủ Backend!' : 'Cannot connect to Backend Server!');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('corpai_user');
    setIsLoggedIn(false);
    setUserInfo(null);
    setView('chat');
  };

  // FETCH DỮ LIỆU TỪ BACKEND
  const fetchUserList = async () => {
    if (currentRole !== 'admin') return;
    try {
      const response = await fetch(`http://localhost:8000/api/admin/users?admin_role=${currentRole}`);
      if (response.ok) {
        const data = await response.json();
        setUserList(data.users || []);
      }
    } catch (error) {
      console.error("Lỗi lấy danh sách User:", error);
    }
  };

  const fetchDocuments = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/documents');
      if (response.ok) {
        const data = await response.json();
        if (data.documents && data.documents.length > 0) {
          setDocuments(data.documents);
        }
        if (data.storage_info) {
          setStorageInfo(data.storage_info); // Cập nhật dung lượng thực từ server
        }
      }
    } catch (error) {
      console.error("Lỗi khi tải danh sách tài liệu:", error);
    }
  };

  const fetchContacts = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/contacts');
      if (response.ok) {
        const data = await response.json();
        setContacts(data.contacts || []);
      }
    } catch (error) {
      console.error("Lỗi lấy danh bạ email:", error);
    }
  };

  const fetchMeetings = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/meetings');
      if (response.ok) {
        const data = await response.json();
        setMeetings(data.meetings || []);
      }
    } catch (error) {
      console.error("Lỗi lấy danh sách cuộc họp:", error);
    }
  };

  const fetchTasks = async () => {
    try {
      const response = await fetch(`http://localhost:8000/api/tasks?user_role=${currentRole}&user_id=${userInfo?.user_id}`);
      if (response.ok) {
        const data = await response.json();
        setTasks(data.tasks || []);
      }
    } catch (error) {
      console.error("Lỗi lấy danh sách task:", error);
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      if (view === 'database') fetchDocuments();
      if (view === 'users') fetchUserList();
      if (view === 'contacts' || view === 'admin-contacts') fetchContacts();
      if (view === 'meetings') fetchMeetings();
      if (view === 'tasks') fetchTasks();
    }
  }, [view, currentRole, isLoggedIn]);

  // HÀM XÓA / GỠ TÀI LIỆU KHỎI HỆ THỐNG
  const handleDeleteDoc = async (fileName) => {
    if (currentRole !== 'admin') {
      alert("⚠️ Chỉ Admin mới có quyền gỡ tài liệu khỏi CSDL!");
      return;
    }

    if (!window.confirm(`XÁC NHẬN GỠ TÀI LIỆU:\n\nBạn có chắc chắn muốn gỡ vĩnh viễn tài liệu '${fileName}'?\nThao tác này sẽ xóa File gốc và toàn bộ Vector Chunks.`)) {
      return;
    }

    try {
      const response = await fetch(`http://localhost:8000/api/documents/${fileName}?admin_role=${currentRole}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (response.ok) {
        alert(`✓ ${data.message}`);
        fetchDocuments();
      } else {
        alert(`x Lỗi: ${data.detail}`);
      }
    } catch (error) {
      alert("x Lỗi kết nối tới máy chủ Backend!");
    }
  };

  // HÀM QUẢN LÝ USER
  const handleSaveUser = async (e) => {
    e.preventDefault();
    if (!selectedUser.user_id || !selectedUser.name) {
      alert("Vui lòng điền đầy đủ Mã nhân viên và Họ tên!");
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/admin/manage-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin_role: currentRole,
          user_id: selectedUser.user_id,
          name: selectedUser.name,
          role: selectedUser.role,
          password: selectedUser.password,
          is_active: selectedUser.is_active
        })
      });

      const data = await response.json();

      if (response.ok) {
        alert(`✓ ${data.message}`);
        setSelectedUser({ user_id: '', name: '', role: 'hr', password: '', is_active: true });
        setIsEditingUser(false);
        fetchUserList();
      } else {
        alert(`x Lỗi: ${data.detail}`);
      }
    } catch (error) {
      alert("x Lỗi kết nối máy chủ Backend!");
    }
  };

  const handleToggleUserStatus = async (user) => {
    if (user.user_id === 'ADMIN01') {
      alert("Không thể vô hiệu hóa tài khoản Admin tối cao!");
      return;
    }

    const newStatus = !user.is_active;
    const statusText = newStatus ? "KÍCH HOẠT LẠI" : "DỪNG HOẠT ĐỘNG";

    if (!window.confirm(`Bạn có chắc muốn ${statusText} tài khoản ${user.user_id} (${user.name})?`)) return;

    try {
      const response = await fetch('http://localhost:8000/api/admin/manage-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          admin_role: currentRole,
          user_id: user.user_id,
          name: user.name,
          role: user.role,
          is_active: newStatus
        })
      });

      if (response.ok) {
        fetchUserList();
      } else {
        alert("x Lỗi khi cập nhật trạng thái!");
      }
    } catch (error) {
      alert("Lỗi kết nối máy chủ!");
    }
  };

  // HÀM METADATA TÀI LIỆU
  const handleStageDocChange = (fileName, currentTag, currentAccess, currentAllowDownload, field, newValue) => {
    if (currentRole !== 'admin') {
      alert("Chỉ Admin mới có quyền chỉnh sửa!");
      return;
    }

    setPendingDocChanges(prev => {
      const existing = prev[fileName] || { 
        tag: currentTag, 
        access: currentAccess, 
        allow_download: currentAllowDownload || 'role_based' 
      };
      return {
        ...prev,
        [fileName]: {
          ...existing,
          [field]: newValue
        }
      };
    });
  };

  const handleSaveAllDocChanges = async () => {
    const fileNames = Object.keys(pendingDocChanges);
    if (fileNames.length === 0) return;

    setIsSavingDocs(true);
    try {
      for (const fileName of fileNames) {
        const change = pendingDocChanges[fileName];
        await fetch('http://localhost:8000/api/documents/update-meta', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: fileName,
            category_tag: change.tag,
            access_role: change.access,
            allow_download: change.allow_download,
            admin_role: currentRole
          })
        });
      }

      setPendingDocChanges({});
      alert("✓ Đã lưu toàn bộ thay đổi vào CSDL thành công!");
      fetchDocuments();
    } catch (error) {
      alert("x Lỗi khi lưu thay đổi!");
    } finally {
      setIsSavingDocs(false);
    }
  };

  const handleDiscardDocChanges = () => {
    setPendingDocChanges({});
  };

  // LOGIC ĐỘNG CHO QUẢN LÝ LỊCH CUỘC HỌP
  const handlePrevMonth = () => {
    setCurrentCalendarDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentCalendarDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentCalendarDate(new Date());
  };

  const getCalendarDays = () => {
    const year = currentCalendarDate.getFullYear();
    const month = currentCalendarDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const startingDayIndex = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;

    const days = [];
    for (let i = 0; i < startingDayIndex; i++) {
      days.push({ day: null, dateStr: null });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const monthStr = (month + 1) < 10 ? `0${month + 1}` : `${month + 1}`;
      const dayStr = d < 10 ? `0${d}` : `${d}`;
      days.push({
        day: d,
        dateStr: `${year}-${monthStr}-${dayStr}`
      });
    }

    return days;
  };

  const handleOpenTrackingModal = (meeting) => {
    setSelectedMeeting(meeting);
    setSummaryInput(meeting.summary || '');
    setTrackingAttendees(meeting.attendees || []);
    setShowMeetingModal(true);
  };

  const handleToggleAttendance = (userId) => {
    setTrackingAttendees(prev => prev.map(att => {
      if (att.user_id === userId) {
        const isCurrentlyPresent = att.status === 'present';
        return {
          ...att,
          status: isCurrentlyPresent ? 'absent' : 'present',
          reason: isCurrentlyPresent ? att.reason || (lang === 'vi' ? 'Chưa nhập lý do' : 'No reason') : ''
        };
      }
      return att;
    }));
  };

  const handleReasonChange = (userId, newReason) => {
    setTrackingAttendees(prev => prev.map(att => {
      if (att.user_id === userId) {
        return { ...att, reason: newReason };
      }
      return att;
    }));
  };

  const handleSaveAllTrackingData = async () => {
    if (!selectedMeeting) return;
    setIsSavingAllTracking(true);

    try {
      const response = await fetch('http://localhost:8000/api/meetings/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...selectedMeeting,
          summary: summaryInput,
          attendees: trackingAttendees,
          user_id: userInfo?.user_id,
          user_role: currentRole
        })
      });

      const data = await response.json();
      if (response.ok) {
        alert("✓ " + (lang === 'vi' ? "Đã lưu tất cả thông tin điểm danh & tóm tắt cuộc họp!" : "Saved all attendance and summary details!"));
        setShowMeetingModal(false);
        fetchMeetings();
      } else {
        alert(`x Lỗi: ${data.detail}`);
      }
    } catch (error) {
      alert("Lỗi kết nối máy chủ!");
    } finally {
      setIsSavingAllTracking(false);
    }
  };

  const handleCreateMeetingSubmit = async (e) => {
    e.preventDefault();
    if (!newMeetingForm.title.trim()) {
      alert("Vui lòng nhập tiêu đề cuộc họp!");
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/meetings/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newMeetingForm,
          user_id: userInfo?.user_id,
          user_role: currentRole
        })
      });

      const data = await response.json();
      if (response.ok) {
        alert("✓ " + (lang === 'vi' ? "Đã lên lịch cuộc họp thành công!" : "Meeting scheduled successfully!"));
        setShowCreateMeetingModal(false);
        setNewMeetingForm({
          title: '',
          date: '2026-10-15',
          start_time: '09:00',
          end_time: '10:30',
          location: 'Phòng Họp A - Tầng 3',
          lead: 'Quản trị viên Hệ thống',
          secretary: 'NV001',
          secretary_name: 'Nguyễn Văn A'
        });
        fetchMeetings();
      } else {
        alert(`x Lỗi: ${data.detail}`);
      }
    } catch (error) {
      alert("Lỗi kết nối máy chủ!");
    }
  };

  const handleExportMeetingWord = async (meetingId) => {
    try {
      const response = await fetch(`http://localhost:8000/api/meetings/${meetingId}/export-word`);
      if (!response.ok) throw new Error("Lỗi khi xuất file Word!");

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Bien_Ban_Hop_${meetingId}.docx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      alert(`x Lỗi xuất file Word: ${error.message}`);
    }
  };

  // LOGIC TASK DASHBOARD
  const handleCreateTaskSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('http://localhost:8000/api/tasks/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newTaskForm,
          user_role: currentRole
        })
      });
      if (response.ok) {
        alert("✓ " + (lang === 'vi' ? "Đã phân công công việc mới thành công!" : "New task assigned successfully!"));
        setShowCreateTaskModal(false);
        setNewTaskForm({ title: '', description: '', department: 'it', assignee_id: 'NV002', assignee_name: 'Trần Thị B', priority: 'Trung bình', deadline: '2026-10-25' });
        fetchTasks();
      }
    } catch (e) {
      alert("Lỗi kết nối máy chủ!");
    }
  };

  const handleUpdateTaskStatus = async (taskId, newStatus) => {
    try {
      const response = await fetch('http://localhost:8000/api/tasks/update-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task_id: taskId,
          status: newStatus,
          user_id: userInfo?.user_id
        })
      });
      if (response.ok) {
        fetchTasks();
      }
    } catch (e) {
      alert("Lỗi cập nhật!");
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!window.confirm(`Bạn có chắc muốn xóa công việc ${taskId}?`)) return;
    try {
      const response = await fetch(`http://localhost:8000/api/tasks/${taskId}?admin_role=${currentRole}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        fetchTasks();
      }
    } catch (e) {
      alert("Lỗi xóa công việc!");
    }
  };

  // HÀM QUẢN LÝ CONTACT EMAIL
  const handleSaveContact = async (e) => {
    e.preventDefault();
    if (!selectedContact.user_id || !selectedContact.email) {
      alert("Vui lòng điền đầy đủ Mã nhân viên và Email!");
      return;
    }

    try {
      const response = await fetch('http://localhost:8000/api/contacts/manage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...selectedContact,
          admin_role: currentRole
        })
      });

      const data = await response.json();
      if (response.ok) {
        alert(`✓ ${data.message}`);
        setSelectedContact({ user_id: '', name: '', email: '', department: 'Kỹ thuật (IT)', position: '' });
        setIsEditingContact(false);
        fetchContacts();
      } else {
        alert(`x Lỗi: ${data.detail}`);
      }
    } catch (error) {
      alert("Không thể kết nối máy chủ!");
    }
  };

  const handleDeleteContact = async (userId) => {
    if (!window.confirm(`Bạn có chắc chắn muốn xóa nhân viên ${userId} khỏi danh bạ email không?`)) return;

    try {
      const response = await fetch(`http://localhost:8000/api/contacts/${userId}?admin_role=${currentRole}`, {
        method: 'DELETE'
      });

      const data = await response.json();
      if (response.ok) {
        alert(`✓ ${data.message}`);
        fetchContacts();
      } else {
        alert(`x Lỗi: ${data.detail}`);
      }
    } catch (error) {
      alert("Lỗi kết nối máy chủ!");
    }
  };

  // HÀM UPLOAD FILE DÙNG CẢ ACCESS_ROLE VÀ ALLOW_DOWNLOAD
  const handleConfirmUpload = async (e) => {
    e.preventDefault();
    if (!uploadFileObj) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', uploadFileObj);
    formData.append('category_tag', uploadCategoryTag);
    formData.append('access_role', uploadAccessRole);
    formData.append('allow_download', uploadAllowDownload);

    try {
      const response = await fetch('http://localhost:8000/api/upload', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();
      if (response.ok) {
        alert(`✓ ${data.message}`);
        setShowUploadModal(false);
        setUploadFileObj(null);
        fetchDocuments();
      } else {
        alert(`x Lỗi upload: ${data.detail || 'Không thể xử lý tài liệu'}`);
      }
    } catch (error) {
      alert(`x Không thể kết nối tới server Backend! ${error.message}`);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadFile = async (fileName) => {
    try {
      const response = await fetch(`http://localhost:8000/api/download/${fileName}?user_role=${currentRole}`);
      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.detail || "Lỗi tải file!");
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (error) {
      alert(`x ${error.message}`);
    }
  };

  // HÀM CHAT RAG
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!inputValue.trim() || isTyping) return;

    const userMessage = inputValue.trim();
    setInputValue('');
    setIsTyping(true);

    const updatedMessages = [...activeChat.messages, { role: 'user', content: userMessage }];
    updateActiveChat(updatedMessages);

    try {
      const response = await fetch('http://localhost:8000/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: updatedMessages.map(msg => ({
            role: msg.role === 'model' ? 'assistant' : 'user',
            content: msg.content
          })),
          user_role: currentRole,
          language: lang
        })
      });

      if (!response.ok) throw new Error('Lỗi máy chủ backend');

      const data = await response.json();
      updateActiveChat([...updatedMessages, { 
        role: 'model', 
        content: data.response, 
        citations: data.citations || [] 
      }]);
    } catch (error) {
      updateActiveChat([...updatedMessages, { 
        role: 'model', 
        content: lang === 'vi' ? 'Lỗi: Không thể kết nối với máy chủ Ollama/FastAPI nội bộ.' : 'Error: Cannot connect to local Ollama/FastAPI server.'
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const updateActiveChat = (newMessages) => {
    setChats(prevChats => prevChats.map(chat => {
      if (chat.id === activeChatId) {
        let title = chat.title;
        if (newMessages.length === 1 && !title.includes('Hỏi')) {
            title = newMessages[0].content.substring(0, 25) + '...';
        }
        return { ...chat, messages: newMessages, title };
      }
      return chat;
    }));
  };

  const handleCreateNewChat = () => {
    const newChat = { id: `chat-${Date.now()}`, title: t.newChat, messages: [] };
    setChats([newChat, ...chats]);
    setActiveChatId(newChat.id);
    setView('chat');
  };

  const visibleDocuments = documents.filter(doc => {
    const activeAccess = pendingDocChanges[doc.name]?.access || doc.access;
    const hasRoleAccess = currentRole === 'admin' || activeAccess === 'all' || activeAccess === currentRole;
    const matchesSearch = doc.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (doc.tag && doc.tag.toLowerCase().includes(searchQuery.toLowerCase()));
    return hasRoleAccess && matchesSearch;
  });

  // MÀN HÌNH ĐĂNG NHẬP
  if (!isLoggedIn) {
    return (
      <div className="min-h-screen w-full bg-slate-900 flex items-center justify-center p-4 font-sans">
        <div className="bg-white w-full max-w-md rounded-2xl shadow-xl overflow-hidden border border-slate-100">
          <div className="bg-indigo-600 p-8 text-center text-white relative">
            <button 
              onClick={toggleLanguage} 
              className="absolute top-4 right-4 text-xs bg-white/20 hover:bg-white/30 text-white font-bold py-1 px-2.5 rounded-lg backdrop-blur-sm transition-all uppercase"
            >
              🌐 {lang}
            </button>

            <div className="w-16 h-16 bg-white/10 rounded-2xl flex items-center justify-center mx-auto mb-3 backdrop-blur-sm">
              <Bot className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">{t.appTitle}</h1>
            <p className="text-indigo-200 text-xs mt-1 font-medium">{t.subTitle}</p>
          </div>

          <form onSubmit={handleLoginSubmit} className="p-8 space-y-5">
            {loginError && (
              <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs p-3 rounded-lg flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{loginError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">{t.userIdLabel}</label>
              <div className="relative">
                <User className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={loginUserId}
                  onChange={(e) => setLoginUserId(e.target.value)}
                  placeholder="Ví dụ: NV001 hoặc ADMIN01"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-mono font-medium"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">{t.passwordLabel}</label>
              <div className="relative">
                <Lock className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all font-medium"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-xl transition-all shadow-md hover:shadow-indigo-500/20 text-sm mt-2 flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{t.loginBtn}</span>
            </button>

            <div className="text-center text-xs text-slate-400 pt-2 flex items-center justify-center gap-1">
              <Shield className="w-3.5 h-3.5 text-emerald-500" />
              <span>{t.ssoFooter}</span>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // GIAO DIỆN CHÍNH
  const renderSidebar = () => (
    <div
      className={`fixed inset-y-0 left-0 z-50 w-72 text-slate-300 transform transition-transform duration-300 ease-in-out flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} md:relative md:translate-x-0`}
      style={{ backgroundColor: branding.leftSidebarColor }}
    >
      <div className="p-4 border-b border-slate-700/50 flex justify-between items-center">
        <div className="flex items-center gap-2 min-w-0 text-white font-semibold text-lg">
          {branding.logoUrl ? (
            <div className="w-10 h-10 shrink-0 bg-white rounded-lg p-1 overflow-hidden">
              <img src={branding.logoUrl} alt="Logo doanh nghiệp" className="w-full h-full object-contain" />
            </div>
          ) : (
            <Bot className="w-6 h-6 shrink-0 text-indigo-400" />
          )}
          <span className="truncate">{branding.companyName || t.appTitle}</span>
        </div>
        <button onClick={() => setSidebarOpen(false)} className="md:hidden p-1 hover:text-white">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 space-y-2">
        <button onClick={handleCreateNewChat} className="w-full flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 px-4 rounded-lg transition-colors font-medium shadow-sm cursor-pointer">
          <Plus className="w-5 h-5" /> {t.newChat}
        </button>

        <button onClick={() => setView('database')} className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-lg transition-colors font-medium cursor-pointer ${view === 'database' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50'}`}>
          <Database className="w-5 h-5 text-emerald-400" /> {t.database}
        </button>

        <button onClick={() => setView('tasks')} className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-lg transition-colors font-medium cursor-pointer ${view === 'tasks' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50'}`}>
          <CheckSquare className="w-5 h-5 text-blue-400" /> {t.tasks}
        </button>

        <button onClick={() => setView('meetings')} className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-lg transition-colors font-medium cursor-pointer ${view === 'meetings' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50'}`}>
          <CalendarIcon className="w-5 h-5 text-purple-400" /> {t.meetings}
        </button>

        <button onClick={() => setView('contacts')} className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-lg transition-colors font-medium cursor-pointer ${view === 'contacts' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50'}`}>
          <Mail className="w-5 h-5 text-amber-400" /> {t.contacts}
        </button>

        {currentRole === 'admin' && (
          <>
            <button onClick={() => setView('users')} className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-lg transition-colors font-medium cursor-pointer ${view === 'users' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50'}`}>
              <Users className="w-5 h-5 text-indigo-400" /> {t.userMgmt}
            </button>
            <button onClick={() => setView('admin-contacts')} className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-lg transition-colors font-medium cursor-pointer ${view === 'admin-contacts' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50'}`}>
              <Shield className="w-5 h-5 text-rose-400" /> {t.adminContacts}
            </button>
            <button onClick={() => setView('branding')} className={`w-full flex items-center gap-3 py-2.5 px-4 rounded-lg transition-colors font-medium cursor-pointer ${view === 'branding' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50'}`}>
              <Settings className="w-5 h-5 text-cyan-400" /> {t.brandingSettings}
            </button>
          </>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 pt-2">
        <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">{t.chatHistory}</div>
        <div className="space-y-1">
          {chats.map(chat => (
            <button key={chat.id} onClick={() => { setActiveChatId(chat.id); setView('chat'); }} className={`w-full flex items-center gap-3 py-2 px-3 rounded-md text-sm truncate transition-colors text-left cursor-pointer ${activeChatId === chat.id && view === 'chat' ? 'bg-slate-800 text-white' : 'hover:bg-slate-800/50 text-slate-400 hover:text-slate-200'}`}>
              <MessageSquare className="w-4 h-4 shrink-0" />
              <span className="truncate">{chat.title}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 border-t border-slate-700/50 bg-slate-800/30 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold text-xs font-mono">
              {userInfo?.user_id || 'ID'}
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-white truncate max-w-[120px]">{userInfo?.name}</span>
              <span className="text-xs text-indigo-300 font-mono uppercase">{currentRole}</span>
            </div>
          </div>
          
          <button onClick={handleLogout} className="p-2 text-slate-400 hover:text-rose-400 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer" title={t.logout}>
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const renderChatArea = () => (
    <div className="flex-1 flex flex-col h-full bg-transparent">
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-4 shadow-sm z-10">
        <div className="flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5 hover:bg-slate-100 rounded-md text-slate-600">
            <Menu className="w-5 h-5" />
          </button>
          <h2 className="font-semibold text-slate-800 hidden sm:block">{activeChat?.title}</h2>
          
          <div className="ml-2 flex items-center gap-2 bg-slate-100 px-3 py-1.5 rounded-full border border-slate-200">
             <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
             <span className="text-xs font-medium text-slate-600 font-mono tracking-tight">{t.airGapped}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-3">
          <button onClick={toggleLanguage} className="flex items-center gap-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md transition-colors border border-slate-200 font-medium cursor-pointer uppercase">
            <Globe className="w-4 h-4" /> <span>{lang}</span>
          </button>

          {currentRole === 'admin' && (
            <button 
              onClick={() => setShowUploadModal(true)} 
              className="flex items-center gap-1.5 text-sm bg-indigo-50 hover:bg-indigo-100 text-indigo-700 py-1.5 px-3 rounded-md border border-indigo-200 font-medium transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{t.uploadBtn}</span>
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6">
        {activeChat.messages.map((msg, idx) => (
          <div key={idx} className={`flex gap-4 max-w-4xl mx-auto ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${msg.role === 'user' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'}`}>
              {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
            </div>
            <div className={`px-4 py-3 rounded-2xl max-w-[85%] text-[15px] leading-relaxed shadow-sm ${msg.role === 'user' ? 'bg-indigo-600 text-white rounded-tr-sm' : 'bg-white text-slate-700 border border-slate-100 rounded-tl-sm'}`}>
              {msg.content}
              {msg.citations && msg.citations.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-100/20 flex items-center gap-2 flex-wrap">
                  {msg.citations.map((cite, i) => {
                    const canDownloadInChat = currentRole === 'admin' || cite.allow_download === 'all' || (cite.allow_download === 'role_based' && (cite.access === 'all' || cite.access === currentRole));

                    return (
                      <div key={i} className="flex items-center gap-2 bg-slate-100/50 border border-slate-200/60 rounded-lg px-2.5 py-1 text-xs text-slate-600">
                        <FileText className="w-3.5 h-3.5 text-indigo-400" />
                        <span className="font-mono bg-white px-1.5 rounded border border-slate-100 font-medium">{cite.file}</span>
                        <span className="text-slate-400">{t.page} {cite.page}</span>
                        
                        {canDownloadInChat ? (
                          <button 
                            onClick={() => handleDownloadFile(cite.file)} 
                            className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded border border-indigo-100 ml-1 cursor-pointer"
                            title="Tải file gốc"
                          >
                            <Download className="w-3 h-3" /> {t.download}
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-mono italic flex items-center gap-0.5 ml-1">
                            <Lock className="w-2.5 h-2.5 text-slate-300" /> Chỉ Xem
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex gap-4 max-w-4xl mx-auto">
             <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center"><Bot className="w-5 h-5" /></div>
             <div className="px-5 py-4 bg-white border border-slate-100 rounded-2xl shadow-sm text-slate-500 text-sm">{t.thinking}</div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="shrink-0 p-4 bg-white border-t border-slate-200">
        <form onSubmit={handleSendMessage} className="max-w-4xl mx-auto relative flex items-end gap-2 bg-slate-50 border border-slate-200 rounded-xl p-2 focus-within:ring-2 focus-within:ring-indigo-500/20 focus-within:border-indigo-400 transition-all shadow-sm">
          <textarea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(e); } }}
            placeholder={t.placeholder}
            className="flex-1 max-h-32 min-h-[44px] bg-transparent border-none focus:outline-none resize-none py-2.5 px-2 text-slate-700 placeholder:text-slate-400"
            rows={1}
          />
          <button type="submit" disabled={!inputValue.trim() || isTyping} className={`p-2.5 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${inputValue.trim() && !isTyping ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
            <Send className="w-5 h-5" />
          </button>
        </form>
        <div className="text-center text-xs text-slate-400 mt-3 font-medium flex items-center justify-center gap-1.5">
          <Lock className="w-3 h-3 text-emerald-500" /> {t.securityFooter}
        </div>
      </div>
    </div>
  );

  const renderDatabaseView = () => (
    <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden relative">
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5"><Menu className="w-5 h-5" /></button>
          <Database className="w-5 h-5 text-emerald-500" />
          <h2 className="font-semibold text-slate-800">{t.docTableTitle}</h2>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={toggleLanguage} className="flex items-center gap-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md border border-slate-200 font-medium cursor-pointer uppercase">
            <Globe className="w-4 h-4" /> <span>{lang}</span>
          </button>
          {currentRole === 'admin' && (
            <button 
              onClick={() => setShowUploadModal(true)} 
              className="flex items-center gap-1.5 text-sm bg-indigo-600 hover:bg-indigo-700 text-white py-1.5 px-3 rounded-md shadow-sm font-medium transition-colors cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{t.uploadBtn}</span>
            </button>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t.statTotal}</div>
              <div className="text-2xl font-bold text-slate-800 mt-1">{visibleDocuments.length} <span className="text-sm font-normal text-slate-400">files</span></div>
            </div>
            <div className="p-3 bg-indigo-50 text-indigo-600 rounded-xl"><FileText className="w-6 h-6" /></div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t.statIndexed}</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">100% <span className="text-sm font-normal text-slate-400">ready</span></div>
            </div>
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><Server className="w-6 h-6" /></div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div>
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{t.statStorage}</div>
              <div className="text-2xl font-bold text-slate-800 mt-1">
                {storageInfo.vector_db_size} <span className="text-xs font-normal text-slate-400">(Tổng: {storageInfo.total_storage_size})</span>
              </div>
            </div>
            <div className="p-3 bg-amber-50 text-amber-600 rounded-xl"><HardDrive className="w-6 h-6" /></div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input 
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="text-xs text-slate-500 uppercase bg-slate-100/70 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">{t.colName}</th>
                  <th className="px-6 py-3.5 font-semibold">{t.colType}</th>
                  <th className="px-6 py-3.5 font-semibold">{t.colTag}</th>
                  <th className="px-6 py-3.5 font-semibold">{t.colDate}</th>
                  <th className="px-6 py-3.5 font-semibold">{t.colAccess}</th>
                  <th className="px-6 py-3.5 font-semibold">Tải file gốc</th>
                  <th className="px-6 py-3.5 font-semibold">{t.colStatus}</th>
                  <th className="px-6 py-3.5 font-semibold text-right">{t.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleDocuments.map((doc) => {
                  const currentStagedTag = pendingDocChanges[doc.name]?.tag || doc.tag || 'Nội bộ';
                  const currentStagedAccess = pendingDocChanges[doc.name]?.access || doc.access || 'all';
                  const currentStagedAllowDownload = pendingDocChanges[doc.name]?.allow_download || doc.allow_download || 'role_based';

                  const canDownloadFile = currentRole === 'admin' || 
                    currentStagedAllowDownload === 'all' || 
                    (currentStagedAllowDownload === 'role_based' && (currentStagedAccess === 'all' || currentStagedAccess === currentRole));

                  return (
                    <tr key={doc.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-medium text-slate-800">
                        <div className="flex items-center gap-2.5">
                          <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span className="truncate max-w-xs">{doc.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">{doc.type}</td>
                      
                      <td className="px-6 py-4">
                        {currentRole === 'admin' ? (
                          <select
                            value={currentStagedTag}
                            onChange={(e) => handleStageDocChange(doc.name, doc.tag, doc.access, doc.allow_download, 'tag', e.target.value)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded-full border focus:outline-none cursor-pointer ${
                              pendingDocChanges[doc.name]?.tag 
                                ? 'bg-amber-100 text-amber-800 border-amber-300 ring-2 ring-amber-400/30 font-bold' 
                                : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                            }`}
                          >
                            {CATEGORY_TAGS.map(tag => (
                              <option key={tag} value={tag}>🏷️ {tag}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600 border border-indigo-200">
                            🏷️ {doc.tag || 'Nội bộ'}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 font-mono text-xs text-slate-500">{doc.date}</td>
                      
                      <td className="px-6 py-4">
                        {currentRole === 'admin' ? (
                          <select
                            value={currentStagedAccess}
                            onChange={(e) => handleStageDocChange(doc.name, doc.tag, doc.access, doc.allow_download, 'access', e.target.value)}
                            className={`text-xs font-bold px-2.5 py-1 rounded-full border focus:outline-none cursor-pointer uppercase ${
                              pendingDocChanges[doc.name]?.access 
                                ? 'bg-amber-100 text-amber-800 border-amber-300 ring-2 ring-amber-400/30' 
                                : 'bg-slate-100 text-slate-700 border-slate-300'
                            }`}
                          >
                            <option value="all">ALL</option>
                            <option value="hr">HR</option>
                            <option value="it">IT</option>
                            <option value="sales">SALES</option>
                            <option value="admin">ADMIN</option>
                          </select>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200 uppercase">
                            {doc.access}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        {currentRole === 'admin' ? (
                          <select
                            value={currentStagedAllowDownload}
                            onChange={(e) => handleStageDocChange(doc.name, doc.tag, doc.access, doc.allow_download, 'allow_download', e.target.value)}
                            className={`text-xs font-semibold px-2 py-1 rounded-full border focus:outline-none cursor-pointer ${
                              pendingDocChanges[doc.name]?.allow_download 
                                ? 'bg-amber-100 text-amber-800 border-amber-300 ring-2 ring-amber-400/30 font-bold' 
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            }`}
                          >
                            <option value="role_based">🎯 Role Based</option>
                            <option value="all">🌐 All Users</option>
                            <option value="admin_only">🔒 Admin Only</option>
                          </select>
                        ) : (
                          <span className="text-xs font-medium text-slate-500">
                            {doc.allow_download === 'all' ? '🌐 Tất cả' : doc.allow_download === 'role_based' ? '🎯 Phòng ban' : '🔒 Khóa'}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-xs font-medium text-emerald-600">{doc.chunks}</td>
                      
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          {canDownloadFile ? (
                            <button 
                              onClick={() => handleDownloadFile(doc.name)} 
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer" 
                              title="Tải file gốc"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                          ) : (
                            <Lock className="w-3.5 h-3.5 text-slate-300 inline mr-1" title="Chỉ được hỏi AI, không được tải file" />
                          )}

                          {currentRole === 'admin' && (
                            <button 
                              onClick={() => handleDeleteDoc(doc.name)} 
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer ml-1" 
                              title="Gỡ tài liệu khỏi CSDL"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {Object.keys(pendingDocChanges).length > 0 && (
        <div className="fixed bottom-6 right-6 bg-slate-900 text-white px-6 py-3.5 rounded-2xl shadow-2xl border border-slate-700 flex items-center gap-4 z-50">
          <div className="flex items-center gap-2 text-sm font-medium">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping"></span>
            <span>{Object.keys(pendingDocChanges).length} unsaved changes</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSaveAllDocChanges}
              disabled={isSavingDocs}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-xl text-sm transition-all shadow-md flex items-center gap-1.5 cursor-pointer"
            >
              <span>{isSavingDocs ? 'Saving...' : 'Save Changes'}</span>
            </button>

            <button
              onClick={handleDiscardDocChanges}
              className="bg-slate-700 hover:bg-slate-600 text-slate-200 font-medium px-3.5 py-2 rounded-xl text-sm transition-all cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const renderTasksView = () => {
    const filteredTasks = tasks.filter(t => taskFilterDept === 'all' || t.department === taskFilterDept);

    return (
      <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5"><Menu className="w-5 h-5" /></button>
            <CheckSquare className="w-5 h-5 text-blue-600" />
            <h2 className="font-semibold text-slate-800">{t.taskTitle}</h2>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={toggleLanguage} className="flex items-center gap-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md border border-slate-200 font-medium cursor-pointer uppercase">
              <Globe className="w-4 h-4" /> <span>{lang}</span>
            </button>
            {currentRole === 'admin' && (
              <button
                onClick={() => setShowCreateTaskModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" /> {t.btnNewTask}
              </button>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{t.statTotalTasks}</div>
              <div className="text-2xl font-bold text-slate-800 mt-1">{filteredTasks.length} <span className="text-sm font-normal text-slate-400">tasks</span></div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-xs font-semibold text-amber-500 uppercase tracking-wider">{t.statInProgress}</div>
              <div className="text-2xl font-bold text-amber-600 mt-1">{filteredTasks.filter(t => t.status === 'in_progress').length}</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-xs font-semibold text-emerald-500 uppercase tracking-wider">{t.statCompleted}</div>
              <div className="text-2xl font-bold text-emerald-600 mt-1">{filteredTasks.filter(t => t.status === 'completed').length}</div>
            </div>
            <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
              <div className="text-xs font-semibold text-indigo-500 uppercase tracking-wider">{t.statTodo}</div>
              <div className="text-2xl font-bold text-indigo-600 mt-1">{filteredTasks.filter(t => t.status === 'todo').length}</div>
            </div>
          </div>

          <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-500 uppercase">{t.filterDept}</span>
              <button onClick={() => setTaskFilterDept('all')} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${taskFilterDept === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{t.allDepts}</button>
              <button onClick={() => setTaskFilterDept('it')} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${taskFilterDept === 'it' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>💻 IT Team</button>
              <button onClick={() => setTaskFilterDept('hr')} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${taskFilterDept === 'hr' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>👥 HR Team</button>
              <button onClick={() => setTaskFilterDept('sales')} className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors ${taskFilterDept === 'sales' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>📈 Sales Team</button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {filteredTasks.map(task => (
              <div key={task.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex flex-col justify-between hover:border-blue-300 transition-all">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-mono font-bold text-blue-600 bg-blue-50 px-2.5 py-0.5 rounded border border-blue-200">{task.id}</span>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                      task.priority === 'Gấp' || task.priority === 'Urgent' ? 'bg-rose-100 text-rose-700' :
                      task.priority === 'Cao' || task.priority === 'High' ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      🔥 {task.priority}
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-800 text-base mb-1.5">{task.title}</h3>
                  <p className="text-xs text-slate-500 mb-4 line-clamp-2">{task.description}</p>

                  <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                    <div className="flex justify-between text-slate-600">
                      <span className="text-slate-400">{t.taskTeam}</span>
                      <span className="font-semibold uppercase text-indigo-600">{task.department}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span className="text-slate-400">{t.taskAssignee}</span>
                      <span className="font-semibold">{task.assignee_name} ({task.assignee_id})</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span className="text-slate-400">{t.taskDeadline}</span>
                      <span className="font-bold text-rose-600 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {task.deadline}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between">
                  <select
                    value={task.status}
                    onChange={(e) => handleUpdateTaskStatus(task.id, e.target.value)}
                    className="text-xs font-bold px-2.5 py-1.5 rounded-lg border bg-slate-50 focus:outline-none cursor-pointer"
                  >
                    <option value="todo">⚪ {t.statTodo}</option>
                    <option value="in_progress">🟡 {t.statInProgress}</option>
                    <option value="completed">🟢 {t.statCompleted}</option>
                    <option value="on_hold">🔴 Hold</option>
                  </select>

                  {currentRole === 'admin' && (
                    <button onClick={() => handleDeleteTask(task.id)} className="text-xs text-rose-500 hover:text-rose-700 font-medium cursor-pointer">
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {showCreateTaskModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                  <CheckSquare className="w-5 h-5 text-blue-600" /> {t.modalTaskTitle}
                </h3>
                <button onClick={() => setShowCreateTaskModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleCreateTaskSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.taskNameInput}</label>
                  <input 
                    type="text" 
                    value={newTaskForm.title}
                    onChange={(e) => setNewTaskForm({...newTaskForm, title: e.target.value})}
                    placeholder="E.g. Upgrade CSDL Server Q4"
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.taskDescInput}</label>
                  <textarea 
                    value={newTaskForm.description}
                    onChange={(e) => setNewTaskForm({...newTaskForm, description: e.target.value})}
                    placeholder="..."
                    rows={3}
                    className="w-full p-3 border border-slate-200 rounded-xl text-xs focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.taskDeptInput}</label>
                    <select 
                      value={newTaskForm.department}
                      onChange={(e) => setNewTaskForm({...newTaskForm, department: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none"
                    >
                      <option value="it">💻 IT Team</option>
                      <option value="hr">👥 HR Team</option>
                      <option value="sales">📈 Sales Team</option>
                      <option value="all">🌐 All Company</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.taskPriorityInput}</label>
                    <select 
                      value={newTaskForm.priority}
                      onChange={(e) => setNewTaskForm({...newTaskForm, priority: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm bg-white focus:outline-none"
                    >
                      <option value="Gấp">🔥 Urgent</option>
                      <option value="Cao">⚡ High</option>
                      <option value="Trung bình">📘 Medium</option>
                      <option value="Thấp">🟢 Low</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.taskAssigneeNameInput}</label>
                    <input 
                      type="text" 
                      value={newTaskForm.assignee_name}
                      onChange={(e) => setNewTaskForm({...newTaskForm, assignee_name: e.target.value})}
                      placeholder="Trần Thị B"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.taskDeadline}</label>
                    <input 
                      type="date" 
                      value={newTaskForm.deadline}
                      onChange={(e) => setNewTaskForm({...newTaskForm, deadline: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-xl text-sm shadow-md transition-all mt-2 cursor-pointer"
                >
                  {t.btnConfirmTask}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderMeetingsView = () => {
    const calendarDays = getCalendarDays();
    const currentMonthYearStr = currentCalendarDate.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', { month: 'long', year: 'numeric' });

    return (
      <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5"><Menu className="w-5 h-5" /></button>
            <CalendarIcon className="w-5 h-5 text-purple-600" />
            <h2 className="font-semibold text-slate-800">{t.meetingTitle}</h2>
          </div>

          <div className="flex items-center gap-3">
            <button onClick={toggleLanguage} className="flex items-center gap-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md border border-slate-200 font-medium cursor-pointer uppercase">
              <Globe className="w-4 h-4" /> <span>{lang}</span>
            </button>
            <button
              onClick={() => setShowCreateMeetingModal(true)}
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold px-4 py-2 rounded-xl shadow-sm flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Plus className="w-4 h-4" /> {t.btnNewMeeting}
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-auto p-6 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-slate-800 capitalize">{currentMonthYearStr}</h3>
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200">
                  <button onClick={handlePrevMonth} className="px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-white rounded-md transition-all cursor-pointer">{t.prevMonth}</button>
                  <button onClick={handleToday} className="px-2.5 py-1 text-xs font-bold text-indigo-600 hover:bg-white rounded-md transition-all cursor-pointer">{t.today}</button>
                  <button onClick={handleNextMonth} className="px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-white rounded-md transition-all cursor-pointer">{t.nextMonth}</button>
                </div>
              </div>

              <span className="text-xs font-semibold bg-purple-50 text-purple-700 px-3.5 py-1.5 rounded-full border border-purple-200">
                {meetings.length} {t.mtgSavedCount}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
              <div>{t.dayMon}</div><div>{t.dayTue}</div><div>{t.dayWed}</div><div>{t.dayThu}</div><div>{t.dayFri}</div><div className="text-rose-400">{t.daySat}</div><div className="text-rose-400">{t.daySun}</div>
            </div>

            <div className="grid grid-cols-7 gap-2">
              {calendarDays.map((item, index) => {
                if (!item.day) {
                  return <div key={`empty-${index}`} className="min-h-[105px] bg-slate-100/30 rounded-xl border border-dashed border-slate-100"></div>;
                }

                const dayMeetings = meetings.filter(m => m.date === item.dateStr);

                return (
                  <div key={item.dateStr} className="min-h-[105px] bg-slate-50/70 border border-slate-200/80 rounded-xl p-2 flex flex-col justify-between hover:border-purple-400 transition-all hover:shadow-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-700 font-mono">{item.day}</span>
                      {dayMeetings.length > 0 && (
                        <span className="w-2 h-2 rounded-full bg-purple-500 animate-pulse"></span>
                      )}
                    </div>

                    <div className="space-y-1 mt-1.5 flex-1 overflow-y-auto max-h-[80px]">
                      {dayMeetings.map(m => (
                        <button
                          key={m.id}
                          onClick={() => handleOpenTrackingModal(m)}
                          className="w-full text-left bg-purple-600 hover:bg-purple-700 text-white p-1.5 rounded-lg text-xs font-medium shadow-xs transition-all block cursor-pointer"
                        >
                          <div className="font-bold truncate">{m.title}</div>
                          <div className="text-[10px] opacity-85 mt-0.5">{m.start_time} - {m.location}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {showCreateMeetingModal && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-6 max-w-lg w-full shadow-2xl border border-slate-100">
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5 text-purple-600" /> {t.modalMeetingTitle}
                </h3>
                <button onClick={() => setShowCreateMeetingModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X className="w-5 h-5" /></button>
              </div>

              <form onSubmit={handleCreateMeetingSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.mtgTitleInput}</label>
                  <input 
                    type="text" 
                    value={newMeetingForm.title}
                    onChange={(e) => setNewMeetingForm({...newMeetingForm, title: e.target.value})}
                    placeholder="E.g. AI Project Evaluation Q4"
                    required
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.mtgDateInput}</label>
                    <input 
                      type="date" 
                      value={newMeetingForm.date}
                      onChange={(e) => setNewMeetingForm({...newMeetingForm, date: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.mtgLocationInput}</label>
                    <input 
                      type="text" 
                      value={newMeetingForm.location}
                      onChange={(e) => setNewMeetingForm({...newMeetingForm, location: e.target.value})}
                      placeholder="Meeting Room A - 3rd Floor"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-purple-500/20"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.mtgStartInput}</label>
                    <input 
                      type="time" 
                      value={newMeetingForm.start_time}
                      onChange={(e) => setNewMeetingForm({...newMeetingForm, start_time: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.mtgEndInput}</label>
                    <input 
                      type="time" 
                      value={newMeetingForm.end_time}
                      onChange={(e) => setNewMeetingForm({...newMeetingForm, end_time: e.target.value})}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.mtgLeadInput}</label>
                    <input 
                      type="text" 
                      value={newMeetingForm.lead}
                      onChange={(e) => setNewMeetingForm({...newMeetingForm, lead: e.target.value})}
                      placeholder="Admin / PM"
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.mtgSecretaryInput}</label>
                    <input 
                      type="text" 
                      value={newMeetingForm.secretary_name}
                      onChange={(e) => setNewMeetingForm({...newMeetingForm, secretary_name: e.target.value})}
                      placeholder="Nguyễn Văn A"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none"
                    />
                  </div>
                </div>

                <button 
                  type="submit" 
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2.5 rounded-xl text-sm shadow-md transition-all mt-2 cursor-pointer"
                >
                  {t.btnConfirmMeeting}
                </button>
              </form>
            </div>
          </div>
        )}

        {showMeetingModal && selectedMeeting && (
          <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
            <div className="bg-white rounded-2xl p-6 max-w-4xl w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <span className="text-xs font-mono font-bold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-md border border-purple-200">{selectedMeeting.id}</span>
                  <h3 className="font-bold text-slate-800 text-2xl mt-1.5">{selectedMeeting.title}</h3>
                  <div className="text-xs text-slate-500 mt-2 flex items-center gap-4 flex-wrap">
                    <span className="flex items-center gap-1 font-medium"><Clock className="w-4 h-4 text-purple-500" /> {selectedMeeting.start_time} - {selectedMeeting.end_time} ({selectedMeeting.date})</span>
                    <span className="flex items-center gap-1 font-medium"><Building className="w-4 h-4 text-purple-500" /> {selectedMeeting.location}</span>
                    <span className="flex items-center gap-1 font-medium"><User className="w-4 h-4 text-purple-500" /> {t.mtgLeadInput}: <strong>{selectedMeeting.lead || 'N/A'}</strong></span>
                  </div>
                </div>
                <button onClick={() => setShowMeetingModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer"><X className="w-6 h-6" /></button>
              </div>

              <div className="space-y-6 border-t border-slate-100 pt-5">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                      <CheckSquare className="w-4 h-4 text-indigo-600" /> {t.trackingTitle}
                    </h4>
                    <span className="text-xs text-slate-400">
                      {t.presentCount} <strong className="text-emerald-600">{trackingAttendees.filter(a => a.status === 'present').length}</strong> / {t.absentCount} <strong className="text-rose-600">{trackingAttendees.filter(a => a.status === 'absent').length}</strong>
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 text-slate-600 uppercase font-semibold border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-3 text-center">{t.colAttendance}</th>
                          <th className="px-4 py-3">{t.colUserId}</th>
                          <th className="px-4 py-3">{t.colFullName}</th>
                          <th className="px-4 py-3">{t.colStatusPresent}</th>
                          <th className="px-4 py-3">{t.colAbsentReason}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {trackingAttendees.map(att => (
                          <tr key={att.user_id} className="hover:bg-slate-100/50 transition-colors">
                            <td className="px-4 py-3 text-center">
                              <input 
                                type="checkbox"
                                checked={att.status === 'present'}
                                onChange={() => handleToggleAttendance(att.user_id)}
                                className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500 cursor-pointer"
                              />
                            </td>
                            <td className="px-4 py-3 font-mono font-bold text-slate-800">{att.user_id}</td>
                            <td className="px-4 py-3 font-semibold text-slate-800">{att.name}</td>
                            <td className="px-4 py-3">
                              {att.status === 'present' ? (
                                <span className="text-emerald-700 font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 inline-block">🟢 Present</span>
                              ) : (
                                <span className="text-rose-700 font-semibold bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200 inline-block">🔴 Absent</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              {att.status === 'absent' ? (
                                <input 
                                  type="text"
                                  value={att.reason || ''}
                                  onChange={(e) => handleReasonChange(att.user_id, e.target.value)}
                                  placeholder="..."
                                  className="w-full px-2.5 py-1 bg-white border border-rose-200 rounded text-xs focus:outline-none focus:border-rose-400"
                                />
                              ) : (
                                <span className="text-slate-400 italic">-</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">{t.mtgSummaryTitle}</h4>
                  <textarea 
                    value={summaryInput}
                    onChange={(e) => setSummaryInput(e.target.value)}
                    placeholder="..."
                    className="w-full p-3.5 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-purple-500/20 font-sans leading-relaxed"
                    rows={4}
                  />
                </div>

                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <button
                    onClick={() => handleExportMeetingWord(selectedMeeting.id)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 px-4 rounded-xl text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <Download className="w-4 h-4" /> {t.btnExportWord}
                  </button>

                  <button
                    onClick={handleSaveAllTrackingData}
                    disabled={isSavingAllTracking}
                    className="bg-purple-600 hover:bg-purple-700 text-white font-bold py-2.5 px-6 rounded-xl text-xs flex items-center gap-2 shadow-md transition-all cursor-pointer"
                  >
                    <CheckSquare className="w-4 h-4" />
                    <span>{isSavingAllTracking ? t.btnSavingTracking : t.btnSaveAllTracking}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderContactsView = () => {
    const filteredContacts = contacts.filter(c => 
      c.name.toLowerCase().includes(contactSearch.toLowerCase()) ||
      c.email.toLowerCase().includes(contactSearch.toLowerCase()) ||
      c.department.toLowerCase().includes(contactSearch.toLowerCase()) ||
      c.user_id.toLowerCase().includes(contactSearch.toLowerCase())
    );

    return (
      <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5"><Menu className="w-5 h-5" /></button>
            <Mail className="w-5 h-5 text-amber-500" />
            <h2 className="font-semibold text-slate-800">{t.contactsTitle}</h2>
          </div>

          <button onClick={toggleLanguage} className="flex items-center gap-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md border border-slate-200 font-medium cursor-pointer uppercase">
            <Globe className="w-4 h-4" /> <span>{lang}</span>
          </button>
        </header>

        <div className="flex-1 overflow-auto p-6 space-y-6">
          {currentRole === 'admin' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-600" />
                <span>{isEditingContact ? 'Edit Email Contact' : 'Add New Email Contact'}</span>
              </h3>
              <form onSubmit={handleSaveContact} className="grid grid-cols-1 md:grid-cols-6 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.colUserId}</label>
                  <input 
                    type="text" 
                    disabled={isEditingContact} 
                    value={selectedContact.user_id} 
                    onChange={(e) => setSelectedContact({...selectedContact, user_id: e.target.value})}
                    placeholder="NV003" 
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500/20 disabled:bg-slate-100" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.colFullName}</label>
                  <input 
                    type="text" 
                    value={selectedContact.name} 
                    onChange={(e) => setSelectedContact({...selectedContact, name: e.target.value})}
                    placeholder="Nguyễn Văn C" 
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.colEmail}</label>
                  <input 
                    type="email" 
                    value={selectedContact.email} 
                    onChange={(e) => setSelectedContact({...selectedContact, email: e.target.value})}
                    placeholder="nvc@corp.com" 
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20" 
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.colDepartment}</label>
                  <select 
                    value={selectedContact.department} 
                    onChange={(e) => setSelectedContact({...selectedContact, department: e.target.value})}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                  >
                    <option value="Ban Giám Đốc">Ban Giám Đốc</option>
                    <option value="Nhân sự (HR)">Nhân sự (HR)</option>
                    <option value="Kỹ thuật (IT)">Kỹ thuật (IT)</option>
                    <option value="Kinh doanh (Sales)">Kinh doanh (Sales)</option>
                    <option value="Tài chính (Finance)">Tài chính (Finance)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.colPosition}</label>
                  <input 
                    type="text" 
                    value={selectedContact.position} 
                    onChange={(e) => setSelectedContact({...selectedContact, position: e.target.value})}
                    placeholder="Senior Specialist" 
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20" 
                  />
                </div>

                <div className="flex items-end gap-2">
                  <button type="submit" className="flex-1 bg-amber-600 hover:bg-amber-700 text-white font-medium py-2 px-3 rounded-lg transition-colors text-sm shadow-sm cursor-pointer">
                    {isEditingContact ? 'Save' : 'Add Email'}
                  </button>
                  {isEditingContact && (
                    <button type="button" onClick={() => { setIsEditingContact(false); setSelectedContact({ user_id: '', name: '', email: '', department: 'Kỹ thuật (IT)', position: '' }); }} className="bg-slate-200 text-slate-700 py-2 px-2 rounded-lg text-sm cursor-pointer">
                      Cancel
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50/50 flex items-center justify-between">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input 
                  type="text"
                  value={contactSearch}
                  onChange={(e) => setContactSearch(e.target.value)}
                  placeholder={t.searchContactPlaceholder}
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-500 transition-all shadow-sm"
                />
              </div>
              <div className="text-xs text-slate-500 font-medium">Found {filteredContacts.length} emails</div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-600">
                <thead className="text-xs text-slate-500 uppercase bg-slate-100/70 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3.5 font-semibold">{t.colUserId}</th>
                    <th className="px-6 py-3.5 font-semibold">{t.colFullName}</th>
                    <th className="px-6 py-3.5 font-semibold">{t.colEmail}</th>
                    <th className="px-6 py-3.5 font-semibold">{t.colDepartment}</th>
                    <th className="px-6 py-3.5 font-semibold">{t.colPosition}</th>
                    {currentRole === 'admin' && <th className="px-6 py-3.5 font-semibold text-right">{t.colAction}</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredContacts.map((item) => (
                    <tr key={item.user_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-slate-800">{item.user_id}</td>
                      <td className="px-6 py-4 font-semibold text-slate-800">{item.name}</td>
                      <td className="px-6 py-4">
                        <a href={`mailto:${item.email}`} className="inline-flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-medium bg-indigo-50 px-2.5 py-1 rounded-md border border-indigo-100">
                          <Mail className="w-3.5 h-3.5" />
                          <span>{item.email}</span>
                        </a>
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        <span className="inline-flex items-center gap-1 text-xs font-medium bg-slate-100 text-slate-700 px-2.5 py-1 rounded-full border border-slate-200">
                          <Building className="w-3 h-3 text-slate-400" /> {item.department}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-slate-600 font-medium">{item.position}</td>
                      {currentRole === 'admin' && (
                        <td className="px-6 py-4 text-right space-x-2">
                          <button 
                            onClick={() => { setSelectedContact(item); setIsEditingContact(true); }}
                            className="text-xs font-medium bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-600 px-2.5 py-1 rounded-md border border-slate-200 cursor-pointer"
                          >
                            Edit
                          </button>
                          <button 
                            onClick={() => handleDeleteContact(item.user_id)}
                            className="text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-600 px-2.5 py-1 rounded-md border border-rose-200 cursor-pointer"
                          >
                            Delete
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderAdminContactsView = () => {
    const deptStats = contacts.reduce((acc, c) => {
      acc[c.department] = (acc[c.department] || 0) + 1;
      return acc;
    }, {});

    return (
      <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5"><Menu className="w-5 h-5" /></button>
            <Shield className="w-5 h-5 text-rose-500" />
            <h2 className="font-semibold text-slate-800">{t.adminContactsTitle}</h2>
          </div>

          <button onClick={toggleLanguage} className="flex items-center gap-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md border border-slate-200 font-medium cursor-pointer uppercase">
            <Globe className="w-4 h-4" /> <span>{lang}</span>
          </button>
        </header>

        <div className="flex-1 overflow-auto p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Total Emails</div>
              <div className="text-2xl font-bold text-slate-800 mt-1">{contacts.length} <span className="text-sm font-normal text-slate-400">accounts</span></div>
            </div>

            {Object.entries(deptStats).map(([dept, count]) => (
              <div key={dept} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{dept}</div>
                <div className="text-2xl font-bold text-indigo-600 mt-1">{count} <span className="text-sm font-normal text-slate-400">emails</span></div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Mail className="w-4 h-4 text-indigo-600" /> CSDL Email All Employees
              </h3>
              <span className="text-xs text-emerald-600 font-semibold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                ● 100% Encrypted Engine
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left text-slate-600">
                <thead className="text-xs text-slate-500 uppercase bg-slate-100/70 border-b border-slate-200">
                  <tr>
                    <th className="px-6 py-3.5 font-semibold">{t.colUserId}</th>
                    <th className="px-6 py-3.5 font-semibold">{t.colFullName}</th>
                    <th className="px-6 py-3.5 font-semibold">{t.colEmail}</th>
                    <th className="px-6 py-3.5 font-semibold">{t.colDepartment}</th>
                    <th className="px-6 py-3.5 font-semibold">{t.colPosition}</th>
                    <th className="px-6 py-3.5 font-semibold text-right">{t.colAction}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contacts.map((item) => (
                    <tr key={item.user_id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-slate-800">{item.user_id}</td>
                      <td className="px-6 py-4 font-semibold text-slate-800">{item.name}</td>
                      <td className="px-6 py-4 font-mono text-indigo-600 font-medium">{item.email}</td>
                      <td className="px-6 py-4">{item.department}</td>
                      <td className="px-6 py-4">{item.position}</td>
                      <td className="px-6 py-4 text-right space-x-2">
                        <button 
                          onClick={() => { setSelectedContact(item); setIsEditingContact(true); setView('contacts'); }}
                          className="text-xs font-medium bg-slate-100 hover:bg-amber-50 text-slate-700 hover:text-amber-600 px-3 py-1.5 rounded-md border border-slate-200 cursor-pointer"
                        >
                          Update
                        </button>
                        <button 
                          onClick={() => handleDeleteContact(item.user_id)}
                          className="text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-600 px-3 py-1.5 rounded-md border border-rose-200 cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderBrandingView = () => (
    <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <Settings className="w-5 h-5 text-indigo-600" />
          <h2 className="font-semibold text-slate-800">Cài đặt Nhận diện Thương hiệu</h2>
        </div>
      </header>

      <div className="flex-1 overflow-auto p-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm max-w-5xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Tên doanh nghiệp</label>
              <input type="text" value={branding.companyName} onChange={(e) => setBranding(prev => ({ ...prev, companyName: e.target.value }))} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">URL Logo</label>
              <div className="flex gap-2">
                <input type="text" placeholder="https://example.com/logo.png" value={branding.logoUrl} onChange={(e) => setBranding(prev => ({ ...prev, logoUrl: e.target.value }))} className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                <label className="cursor-pointer bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-medium px-3 py-2 rounded-lg text-sm shrink-0 flex items-center border border-indigo-200">
                  Tải từ máy
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleBrandingAssetUpload(e, 'logoUrl')} />
                </label>
              </div>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">URL Watermark nền</label>
              <div className="flex gap-2">
                <input type="text" placeholder="https://example.com/watermark.png" value={branding.bgWatermarkUrl} onChange={(e) => setBranding(prev => ({ ...prev, bgWatermarkUrl: e.target.value }))} className="flex-1 min-w-0 px-3 py-2 border border-slate-300 rounded-lg text-sm" />
                <label className="cursor-pointer bg-indigo-50 hover:bg-indigo-100 text-indigo-600 font-medium px-3 py-2 rounded-lg text-sm shrink-0 flex items-center border border-indigo-200">
                  Tải từ máy
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleBrandingAssetUpload(e, 'bgWatermarkUrl')} />
                </label>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Màu thanh sidebar trái</label>
              <div className="flex gap-2">
                <input type="color" value={branding.leftSidebarColor} onChange={(e) => setBranding(prev => ({ ...prev, leftSidebarColor: e.target.value }))} className="h-10 w-14 rounded border border-slate-300 bg-white p-1 cursor-pointer" />
                <input type="text" value={branding.leftSidebarColor} onChange={(e) => setBranding(prev => ({ ...prev, leftSidebarColor: e.target.value }))} className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Màu thanh sidebar phải</label>
              <div className="flex gap-2">
                <input type="color" value={branding.rightSidebarColor} onChange={(e) => setBranding(prev => ({ ...prev, rightSidebarColor: e.target.value }))} className="h-10 w-14 rounded border border-slate-300 bg-white p-1 cursor-pointer" />
                <input type="text" value={branding.rightSidebarColor} onChange={(e) => setBranding(prev => ({ ...prev, rightSidebarColor: e.target.value }))} className="flex-1 px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono" />
              </div>
            </div>
          </div>
          <button type="button" onClick={handleSaveBranding} className="mt-5 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 cursor-pointer">
            Lưu Cấu hình Thương hiệu
          </button>
        </div>
      </div>
    </div>
  );

  const renderUserManagementView = () => (
    <div className="flex-1 flex flex-col h-full bg-slate-50 overflow-hidden">
      <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <button onClick={() => setSidebarOpen(true)} className="md:hidden p-1.5"><Menu className="w-5 h-5" /></button>
          <Users className="w-5 h-5 text-indigo-500" />
          <h2 className="font-semibold text-slate-800">{t.userTableTitle}</h2>
        </div>

        <button onClick={toggleLanguage} className="flex items-center gap-1 text-sm bg-slate-100 hover:bg-slate-200 text-slate-700 py-1.5 px-3 rounded-md border border-slate-200 font-medium cursor-pointer uppercase">
          <Globe className="w-4 h-4" /> <span>{lang}</span>
        </button>
      </header>

      <div className="flex-1 overflow-auto p-6 space-y-6">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <h3 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-indigo-600" />
            <span>{isEditingUser ? 'Edit Employee Details' : 'Add New User ID'}</span>
          </h3>
          <form onSubmit={handleSaveUser} className="grid grid-cols-1 md:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.colUserId}</label>
              <input 
                type="text" 
                disabled={isEditingUser} 
                value={selectedUser.user_id} 
                onChange={(e) => setSelectedUser({...selectedUser, user_id: e.target.value})}
                placeholder="NV003" 
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 disabled:bg-slate-100 font-mono" 
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.colFullName}</label>
              <input 
                type="text" 
                value={selectedUser.name} 
                onChange={(e) => setSelectedUser({...selectedUser, name: e.target.value})}
                placeholder="Nguyễn Văn C" 
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20" 
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Role (RBAC)</label>
              <select 
                value={selectedUser.role} 
                onChange={(e) => setSelectedUser({...selectedUser, role: e.target.value})}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white"
              >
                {ROLES.map(r => (
                  <option key={r.id} value={r.id}>{lang === 'vi' ? r.labelVi : r.labelEn}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">{t.passwordLabel}</label>
              <input 
                type="password" 
                value={selectedUser.password || ''} 
                onChange={(e) => setSelectedUser({...selectedUser, password: e.target.value})}
                placeholder="••••••••" 
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20" 
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Status</label>
              <select 
                value={selectedUser.is_active ? 'active' : 'inactive'} 
                onChange={(e) => setSelectedUser({...selectedUser, is_active: e.target.value === 'active'})}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 font-medium"
              >
                <option value="active">🟢 Active</option>
                <option value="inactive">🔴 Inactive</option>
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button type="submit" className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-3 rounded-lg transition-colors text-sm shadow-sm cursor-pointer">
                {isEditingUser ? 'Save' : 'Add'}
              </button>
              {isEditingUser && (
                <button type="button" onClick={() => { setIsEditingUser(false); setSelectedUser({ user_id: '', name: '', role: 'hr', password: '', is_active: true }); }} className="bg-slate-200 text-slate-700 py-2 px-2 rounded-lg text-sm cursor-pointer">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left text-slate-600">
              <thead className="text-xs text-slate-500 uppercase bg-slate-100/70 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3.5 font-semibold">{t.colUserId}</th>
                  <th className="px-6 py-3.5 font-semibold">{t.colFullName}</th>
                  <th className="px-6 py-3.5 font-semibold">{t.colAccess}</th>
                  <th className="px-6 py-3.5 font-semibold">{t.colStatusPresent}</th>
                  <th className="px-6 py-3.5 font-semibold text-right">{t.colAction}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {userList.map((u) => (
                  <tr key={u.user_id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4 font-bold text-slate-800 font-mono">{u.user_id}</td>
                    <td className="px-6 py-4 font-medium text-slate-700">{u.name}</td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600 border border-indigo-200 uppercase">
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleUserStatus(u)}
                        title="Toggle Status"
                        className="focus:outline-none cursor-pointer"
                      >
                        {u.is_active ? (
                          <span className="inline-flex items-center gap-1 text-xs text-emerald-700 font-medium bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-200 transition-colors">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Active
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-rose-700 font-medium bg-rose-50 hover:bg-rose-100 px-2.5 py-1 rounded-full border border-rose-200 transition-colors">
                            <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span> Inactive
                          </span>
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => { setSelectedUser({...u, password: ''}); setIsEditingUser(true); }}
                        className="text-xs font-medium bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-600 px-3 py-1.5 rounded-md border border-slate-200 transition-colors cursor-pointer"
                      >
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-slate-100 font-sans overflow-hidden">
      {sidebarOpen && <div className="fixed inset-0 bg-slate-900/50 z-40 md:hidden" onClick={() => setSidebarOpen(false)} />}
      {renderSidebar()}
      
      {/* KHUNG NỘI DUNG CHÍNH (Áp dụng Background Watermark mờ) */}
      <main 
        className="flex-1 overflow-y-auto relative bg-slate-50"
      >
        {branding.bgWatermarkUrl && (
          <div className="absolute inset-0 pointer-events-none z-0 flex items-center justify-center overflow-hidden">
            <img
              src={branding.bgWatermarkUrl}
              alt="Watermark nền"
              className="w-full h-full object-cover select-none"
              style={{ opacity: 0.03 }}
            />
          </div>
        )}

        {/* Lớp phủ làm watermark chìm trong nền mà không che nội dung */}
        <div className={`relative z-10 h-full w-full overflow-hidden ${view === 'chat' ? 'p-0' : 'p-6'}`}>
          
          {view === 'chat' && renderChatArea()}
          {view === 'database' && renderDatabaseView()}
          {view === 'tasks' && renderTasksView()}
          {view === 'meetings' && renderMeetingsView()}
          {view === 'contacts' && renderContactsView()}
          {view === 'admin-contacts' && renderAdminContactsView()}
          {view === 'users' && renderUserManagementView()}
          {view === 'branding' && renderBrandingView()}

        </div>
      </main>

      {/* RIGHT QUICK-ACCESS SIDEBAR */}
      <aside className="w-16 border-l border-slate-200 flex flex-col items-center py-6 gap-6 shadow-sm z-20" style={{ backgroundColor: branding.rightSidebarColor }}>
        <button
          onClick={() => {
            setView('tasks');
            setUnreadNotifs(prev => ({ ...prev, tasks: false }));
          }}
          className="relative p-3 text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-all"
          title="Công việc được giao"
        >
          <CheckSquare className="w-6 h-6" />
          {unreadNotifs.tasks && (
            <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse" />
          )}
        </button>

        <button
          onClick={() => {
            setView('meetings');
            setUnreadNotifs(prev => ({ ...prev, meetings: false }));
          }}
          className="relative p-3 text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-all"
          title="Lịch cuộc họp mới"
        >
          <CalendarIcon className="w-6 h-6" />
          {unreadNotifs.meetings && (
            <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse" />
          )}
        </button>

        <button
          onClick={() => {
            setView('database');
            setUnreadNotifs(prev => ({ ...prev, docs: false }));
          }}
          className="relative p-3 text-slate-600 hover:text-indigo-600 hover:bg-slate-100 rounded-xl transition-all"
          title="Cơ sở dữ liệu & File mới"
        >
          <Database className="w-6 h-6" />
          {unreadNotifs.docs && (
            <span className="absolute top-2 right-2 w-3 h-3 bg-red-500 rounded-full border-2 border-white animate-pulse" />
          )}
        </button>
      </aside>

      {showUploadModal && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl border border-slate-100">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                <Upload className="w-5 h-5 text-indigo-600" /> Upload & Config Access
              </h3>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmUpload} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Select Document File</label>
                <input 
                  type="file" 
                  accept=".pdf,.docx,.xls,.xlsx"
                  onChange={(e) => setUploadFileObj(e.target.files[0])}
                  required
                  className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Category Tag</label>
                <select 
                  value={uploadCategoryTag} 
                  onChange={(e) => setUploadCategoryTag(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  {CATEGORY_TAGS.map(tag => (
                    <option key={tag} value={tag}>🏷️ {tag}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Quyền Chat/Hỏi AI (RBAC)</label>
                <select 
                  value={uploadAccessRole} 
                  onChange={(e) => setUploadAccessRole(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="all">🌐 ALL (Tất cả nhân viên)</option>
                  <option value="hr">👥 HR Dept</option>
                  <option value="it">💻 IT Dept</option>
                  <option value="sales">📈 SALES Dept</option>
                  <option value="admin">🔒 ADMIN ONLY</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Quyền Tải File Gốc (Download Policy)</label>
                <select 
                  value={uploadAllowDownload} 
                  onChange={(e) => setUploadAllowDownload(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="role_based">🎯 Theo Phòng ban & Admin</option>
                  <option value="all">🌐 Tất cả Nhân viên</option>
                  <option value="admin_only">🔒 Chỉ Admin Tối cao</option>
                </select>
              </div>

              <button 
                type="submit" 
                disabled={isUploading || !uploadFileObj}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-xl transition-all shadow-md text-sm mt-2 flex items-center justify-center gap-2 cursor-pointer"
              >
                {isUploading ? 'Vectorizing...' : 'Upload & Vectorize'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}