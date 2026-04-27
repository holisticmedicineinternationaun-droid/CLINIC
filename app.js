/**
 * Medical Clinic Management System
 * Developer: Dr. Layla Skak
 * Improvement & Formatting: Antigravity AI
 */

// --- State Management ---
class ClinicState {
    constructor() {
        this.patients = JSON.parse(localStorage.getItem('patients')) || [];
        this.diagnosisSessions = JSON.parse(localStorage.getItem('diagnosisSessions')) || [];
        this.currentPatientId = null;
        this.currentDiagnosisSession = null;
    }

    savePatients() {
        localStorage.setItem('patients', JSON.stringify(this.patients));
    }

    saveDiagnosis() {
        localStorage.setItem('diagnosisSessions', JSON.stringify(this.diagnosisSessions));
    }
}

const state = new ClinicState();

// --- UI Components ---
const UI = {
    // Navigation
    initNavigation() {
        const tabs = ['patients', 'diagnosis', 'appointments', 'billing'];
        tabs.forEach(tab => {
            document.getElementById(`show-${tab}`).addEventListener('click', (e) => {
                this.switchTab(tab, e.target);
            });
        });
    },

    switchTab(tabName, targetBtn) {
        // Update Buttons
        document.querySelectorAll('.quick-actions .btn').forEach(btn => btn.classList.remove('active'));
        targetBtn.classList.add('active');

        // Update Sections
        const sections = ['patient-section', 'diagnosis-section', 'appointments-section', 'billing-section'];
        sections.forEach(id => {
            document.getElementById(id).style.display = id.startsWith(tabName) ? 'block' : 'none';
        });
    },

    // Patient Rendering
    renderPatientList(query = '') {
        const listContainer = document.getElementById('patient-list');
        const filtered = query 
            ? state.patients.filter(p => p.name.includes(query) || p.medicalNumber.includes(query))
            : state.patients;

        if (filtered.length === 0) {
            listContainer.innerHTML = `
                <div class="empty-state">
                    <i class="bi bi-person-x"></i>
                    <p>${query ? 'لا توجد نتائج بحث' : 'لا يوجد مرضى مسجلين حالياً'}</p>
                </div>
            `;
            return;
        }

        listContainer.innerHTML = filtered.map(patient => `
            <div class="card patient-card">
                <h4>${patient.name}</h4>
                <div class="patient-info">
                    <div class="info-item"><strong>الرقم الطبي:</strong> #${patient.medicalNumber}</div>
                    <div class="info-item"><strong>العمر:</strong> ${patient.age} سنة</div>
                    <div class="info-item"><strong>الجنس:</strong> ${patient.gender === 'male' ? 'ذكر' : 'أنثى'}</div>
                    <div class="info-item"><strong>فصيلة الدم:</strong> ${patient.bloodType || '---'}</div>
                </div>
                <div class="patient-actions">
                    <button class="btn btn-outline btn-sm" onclick="editPatient('${patient.id}')">
                        <i class="bi bi-pencil"></i> تعديل
                    </button>
                    <button class="btn btn-primary btn-sm" onclick="startDiagnosis('${patient.id}')">
                        <i class="bi bi-clipboard2-pulse"></i> تشخيص
                    </button>
                    <button class="btn btn-danger btn-sm" onclick="deletePatient('${patient.id}')">
                        <i class="bi bi-trash"></i>
                    </button>
                </div>
            </div>
        `).join('');
    },

    showPatientForm(patient = null) {
        const overlay = document.getElementById('patient-form-container');
        const isEdit = !!patient;

        overlay.innerHTML = `
            <div class="card" style="width: 100%; max-width: 500px; position: relative;">
                <button class="btn btn-outline" style="position: absolute; left: 1rem; top: 1rem; padding: 0.25rem 0.5rem;" onclick="closePatientForm()">
                    <i class="bi bi-x-lg"></i>
                </button>
                <h2>${isEdit ? 'تعديل بيانات مريض' : 'إضافة مريض جديد'}</h2>
                <form id="patient-form" onsubmit="handlePatientSubmit(event, ${isEdit ? `'${patient.id}'` : 'null'})">
                    <div class="form-group">
                        <label>الاسم الكامل</label>
                        <input type="text" id="f-name" required value="${patient?.name || ''}">
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>العمر</label>
                            <input type="number" id="f-age" required value="${patient?.age || ''}">
                        </div>
                        <div class="form-group">
                            <label>الجنس</label>
                            <select id="f-gender">
                                <option value="male" ${patient?.gender === 'male' ? 'selected' : ''}>ذكر</option>
                                <option value="female" ${patient?.gender === 'female' ? 'selected' : ''}>أنثى</option>
                            </select>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label>رقم الملف الطبي</label>
                            <input type="text" id="f-medicalNumber" required value="${patient?.medicalNumber || ''}">
                        </div>
                        <div class="form-group">
                            <label>فصيلة الدم</label>
                            <select id="f-bloodType">
                                <option value="">اختر</option>
                                ${['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(type => 
                                    `<option value="${type}" ${patient?.bloodType === type ? 'selected' : ''}>${type}</option>`
                                ).join('')}
                            </select>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 1rem;">
                        ${isEdit ? 'تحديث البيانات' : 'حفظ المريض'}
                    </button>
                </form>
            </div>
        `;
        overlay.style.display = 'flex';
    },

    // Diagnosis Flow Rendering
    renderDiagnosisStart(patient) {
        const container = document.getElementById('diagnosis-content');
        container.innerHTML = `
            <div class="diag-step">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem;">
                    <h3><i class="bi bi-person-check"></i> تشخيص المريض: ${patient.name}</h3>
                    <button class="btn btn-outline btn-sm" onclick="cancelDiagnosis()">إلغاء</button>
                </div>
                
                <h4 style="margin-bottom: 1rem;">1. اختر نوع العلة الأساسي:</h4>
                <div class="option-grid">
                    <div class="diag-option" onclick="selectAilmentType('روحية')">
                        <i class="bi bi-stars"></i>
                        <span>علة روحية</span>
                        <small style="display: block; opacity: 0.7;">(سحر، عين، حسد)</small>
                    </div>
                    <div class="diag-option" onclick="selectAilmentType('نفسية')">
                        <i class="bi bi-brain"></i>
                        <span>علة نفسية</span>
                        <small style="display: block; opacity: 0.7;">(قلق، اكتئاب، اضطراب)</small>
                    </div>
                    <div class="diag-option" onclick="selectAilmentType('عاطفية')">
                        <i class="bi bi-heart-pulse"></i>
                        <span>علة عاطفية</span>
                        <small style="display: block; opacity: 0.7;">(حزن، غضب، صدمة)</small>
                    </div>
                </div>
            </div>
        `;
    }
};

// --- Logic Handlers ---

function handlePatientSubmit(e, id) {
    e.preventDefault();
    const data = {
        id: id || Date.now().toString(),
        name: document.getElementById('f-name').value,
        age: document.getElementById('f-age').value,
        gender: document.getElementById('f-gender').value,
        medicalNumber: document.getElementById('f-medicalNumber').value,
        bloodType: document.getElementById('f-bloodType').value,
        checkInDate: new Date().toISOString()
    };

    if (id) {
        const index = state.patients.findIndex(p => p.id === id);
        state.patients[index] = data;
    } else {
        state.patients.push(data);
    }

    state.savePatients();
    UI.renderPatientList();
    closePatientForm();
}

window.editPatient = (id) => {
    const patient = state.patients.find(p => p.id === id);
    UI.showPatientForm(patient);
};

window.deletePatient = (id) => {
    if (confirm('هل أنت متأكد من حذف سجل هذا المريض؟')) {
        state.patients = state.patients.filter(p => p.id !== id);
        state.savePatients();
        UI.renderPatientList();
    }
};

window.closePatientForm = () => {
    document.getElementById('patient-form-container').style.display = 'none';
};

window.startDiagnosis = (id) => {
    const patient = state.patients.find(p => p.id === id);
    state.currentPatientId = id;
    state.currentDiagnosisSession = {
        id: Date.now().toString(),
        patientId: id,
        date: new Date().toISOString(),
        answers: {}
    };
    
    UI.switchTab('diagnosis', document.getElementById('show-diagnosis'));
    UI.renderDiagnosisStart(patient);
};

window.cancelDiagnosis = () => {
    state.currentDiagnosisSession = null;
    document.getElementById('diagnosis-content').innerHTML = `
        <div class="empty-state">
            <i class="bi bi-person-check"></i>
            <p>يرجى اختيار مريض من القائمة لبدء جلسة تشخيص جديدة</p>
            <button class="btn btn-primary" onclick="document.getElementById('show-patients').click()">الذهاب لقائمة المرضى</button>
        </div>
    `;
};

// --- Sub-type Selection ---
window.selectAilmentType = (type) => {
    state.currentDiagnosisSession.ailmentType = type;
    const container = document.getElementById('diagnosis-content');
    
    let options = [];
    if (type === 'روحية') options = ['سحر', 'عين', 'حسد'];
    else if (type === 'نفسية') options = ['قلق', 'اكتئاب', 'رهاب', 'اضطراب ثنائي القطب'];
    else if (type === 'عاطفية') options = ['حزن عميق', 'غضب مكتوم', 'صدمة عاطفية', 'فرط حساسية'];

    container.innerHTML = `
        <div class="diag-step text-center">
            <h3><i class="bi bi-chevron-left"></i> نوع العلة ال${type}ة:</h3>
            <div class="option-grid">
                ${options.map(opt => `
                    <div class="diag-option" onclick="selectAilmentSubtype('${opt}')">
                        <span>${opt}</span>
                    </div>
                `).join('')}
            </div>
            <button class="btn btn-outline" style="margin-top: 2rem;" onclick="startDiagnosis('${state.currentPatientId}')">الرجوع</button>
        </div>
    `;
};

window.selectAilmentSubtype = (subtype) => {
    state.currentDiagnosisSession.ailmentSubtype = subtype;
    renderFoodMoodQuestions();
};

function renderFoodMoodQuestions() {
    const container = document.getElementById('diagnosis-content');
    container.innerHTML = `
        <div class="diag-step" style="max-width: 600px; margin: 0 auto;">
            <h3>2. تحليل العادات والمزاج</h3>
            <div class="card" style="margin-top: 1.5rem;">
                <div class="form-group">
                    <label>ما هو نوع الغذاء الغالب؟</label>
                    <input type="text" id="food-type" placeholder="مثلاً: حار، رطب، جاف، بارد...">
                </div>
                <div class="form-group">
                    <label>المزاج العام حالياً:</label>
                    <select id="mood-type">
                        <option value="حار">حار (حيوي/منفعل)</option>
                        <option value="بارد">بارد (هادئ/خامل)</option>
                        <option value="رطب">رطب (مرن/سلس)</option>
                        <option value="جاف">جاف (متصلب/دقيق)</option>
                    </select>
                </div>
                <button class="btn btn-primary" style="width: 100%;" onclick="saveFoodMood()">المتابعة لفحص الأجهزة</button>
            </div>
        </div>
    `;
}

window.saveFoodMood = () => {
    state.currentDiagnosisSession.foodType = document.getElementById('food-type').value;
    state.currentDiagnosisSession.mood = document.getElementById('mood-type').value;
    renderSystemSelection();
};

function renderSystemSelection() {
    const container = document.getElementById('diagnosis-content');
    container.innerHTML = `
        <div class="diag-step">
            <h3>3. فحص أجهزة الجسم</h3>
            <p>اختر النظام الذي تظهر فيه الأعراض بشكل أوضح:</p>
            <div class="option-grid">
                <div class="diag-option" onclick="renderSystemQuestions('digestive')">
                    <i class="bi bi-activity"></i>
                    <span>الجهاز الهضمي</span>
                </div>
                <div class="diag-option" onclick="renderSystemQuestions('respiratory')">
                    <i class="bi bi-wind"></i>
                    <span>الجهاز التنفسي</span>
                </div>
                <div class="diag-option" onclick="renderSystemQuestions('nervous')">
                    <i class="bi bi-lightning"></i>
                    <span>الجهاز العصبي</span>
                </div>
            </div>
        </div>
    `;
}

const systemsQuestions = {
    digestive: ["هل تعاني من آلام متكررة في المعدة؟", "هل هناك انتفاخ أو غازات مستمرة؟", "هل تعاني من إمساك أو إسهال مزمن؟", "هل هناك شعور بالحموضة أو الحرقة؟"],
    respiratory: ["هل تعاني من ضيق في التنفس؟", "هل هناك سعال مزم أو بلغم؟", "هل تشعر بآلام في الصدر عند التنفس؟", "هل تعاني من كتمة في الصباح؟"],
    nervous: ["هل تعاني من صداع نصفي أو كلي؟", "هل تشعر بتنميل في الأطراف؟", "هل هناك أرق أو اضطراب في النوم؟", "هل تعاني من نسيان مفاجئ أو تشتت؟"]
};

window.renderSystemQuestions = (system) => {
    state.currentDiagnosisSession.selectedSystem = system;
    const questions = systemsQuestions[system];
    const container = document.getElementById('diagnosis-content');
    
    container.innerHTML = `
        <div class="diag-step">
            <h3>أسئلة ${system === 'digestive' ? 'الجهاز الهضمي' : system === 'respiratory' ? 'الجهاز التنفسي' : 'الجهاز العصبي'}</h3>
            <div class="card" style="margin-top: 1.5rem;">
                ${questions.map((q, i) => `
                    <div style="margin-bottom: 1.5rem; padding-bottom: 1rem; border-bottom: 1px solid #f1f5f9;">
                        <p style="margin-bottom: 0.5rem; font-weight: 500;">${i+1}. ${q}</p>
                        <div style="display: flex; gap: 2rem;">
                            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                                <input type="radio" name="q${i}" value="yes" checked> نعم
                            </label>
                            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                                <input type="radio" name="q${i}" value="no"> لا
                            </label>
                        </div>
                    </div>
                `).join('')}
                <button class="btn btn-primary" style="width: 100%;" onclick="finishDiagnosis()">استخراج النتيجة النهائية</button>
            </div>
        </div>
    `;
};

window.finishDiagnosis = () => {
    const session = state.currentDiagnosisSession;
    const questions = systemsQuestions[session.selectedSystem];
    let yesCount = 0;
    
    questions.forEach((_, i) => {
        if (document.querySelector(`input[name="q${i}"]:checked`).value === 'yes') yesCount++;
    });

    let result = "";
    let badgeClass = "";
    if (yesCount >= 3) { result = "حالة متقدمة - تتطلب تدخل علاجي مكثف ومتابعة دقيقة."; badgeClass = "badge-urgent"; }
    else if (yesCount >= 1) { result = "حالة متوسطة - تحتاج إلى برنامج وقائي وجلسات متابعة."; badgeClass = "badge-followup"; }
    else { result = "حالة مستقرة - يوصى بالحفاظ على النمط الصحي العام."; badgeClass = "badge-normal"; }

    session.yesCount = yesCount;
    session.resultText = result;
    state.diagnosisSessions.push(session);
    state.saveDiagnosis();

    renderFinalResult(session, badgeClass);
};

function renderFinalResult(session, badgeClass) {
    const container = document.getElementById('diagnosis-content');
    const patient = state.patients.find(p => p.id === session.patientId);
    
    container.innerHTML = `
        <div class="diag-step result-card card" style="max-width: 800px; margin: 0 auto;">
            <div style="text-align: center; margin-bottom: 2rem;">
                <i class="bi bi-file-earmark-medical" style="font-size: 3rem; color: var(--primary-color);"></i>
                <h2 style="margin-top: 1rem;">التقرير الطبي للتشخيص</h2>
            </div>
            
            <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 2rem; margin-bottom: 2rem;">
                <div>
                    <p><strong>المريض:</strong> ${patient.name}</p>
                    <p><strong>التاريخ:</strong> ${new Date(session.date).toLocaleDateString('ar-EG')}</p>
                    <p><strong>نوع العلة:</strong> ${session.ailmentType} (${session.ailmentSubtype})</p>
                </div>
                <div>
                    <p><strong>النظام المتأثر:</strong> ${session.selectedSystem === 'digestive' ? 'الهضمي' : session.selectedSystem === 'respiratory' ? 'التنفسي' : 'العصبي'}</p>
                    <p><strong>المزاج:</strong> ${session.mood}</p>
                    <p><strong>نوع الغذاء:</strong> ${session.foodType}</p>
                </div>
            </div>
            
            <div style="background: white; padding: 1.5rem; border-radius: 8px; border-right: 5px solid ${badgeClass === 'badge-urgent' ? 'var(--error)' : badgeClass === 'badge-followup' ? 'var(--warning)' : 'var(--success)'}">
                <span class="result-badge ${badgeClass}" style="margin-bottom: 0.5rem;">تشخيص الحالة</span>
                <p style="font-size: 1.1rem; font-weight: 500;">${session.resultText}</p>
            </div>
            
            <div style="margin-top: 2rem; display: flex; gap: 1rem;">
                <button class="btn btn-primary" onclick="window.print()">
                    <i class="bi bi-printer"></i> طباعة التقرير
                </button>
                <button class="btn btn-outline" onclick="cancelDiagnosis()">إغلاق</button>
            </div>
        </div>
    `;
}

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
    UI.initNavigation();
    UI.renderPatientList();

    // Patient search
    document.getElementById('patient-search').addEventListener('input', (e) => {
        UI.renderPatientList(e.target.value);
    });

    // Add patient button
    document.getElementById('add-patient-btn').addEventListener('click', () => {
        UI.showPatientForm();
    });
});
