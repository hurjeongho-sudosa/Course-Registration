/**
 * 아르페지오 피아노 아카데미 - 수강신청 SPA 핵심 비즈니스 로직 및 렌더링 컨트롤러
 */

// ==========================================
// [1] 초기 기본 더미 데이터셋 정의
// ==========================================
const DEFAULT_PIANO_CLASSES = [
  {
    id: 1,
    title: "체르니 100 마스터 클래스",
    instructor: "클라라 슈만 교수",
    time: "월/수 14:00 - 15:30",
    level: "초급",
    difficulty: 2,
    max: 5,
    current: 2,
    weeklyHours: 3.0,
    description: "기초 피아노 연주법과 테크닉을 체르니 100을 통해 마스터하는 정통 클래스"
  },
  {
    id: 2,
    title: "쇼팽 녹턴 & 발라드 감성 클래스",
    instructor: "프레데리크 쇼팽",
    time: "화/목 19:00 - 20:30",
    level: "고급",
    difficulty: 5,
    max: 3,
    current: 3, // 마감 테스트용 풀방 데이터
    weeklyHours: 3.0,
    description: "쇼팽의 대표 명곡들의 루바토 기법과 깊은 감정 선율 표현력을 연마합니다."
  },
  {
    id: 3,
    title: "직장인을 위한 성인 재즈 피아노",
    instructor: "빌 에반스",
    time: "금 19:30 - 21:30",
    level: "중급",
    difficulty: 3,
    max: 8,
    current: 5,
    weeklyHours: 2.0,
    description: "코드 반주법과 재즈 스윙 리듬, 기본 블루스 스케일 즉흥 연주 실습"
  },
  {
    id: 4,
    title: "영화 음악 & 뉴에이지 레퍼토리",
    instructor: "히사이시 조",
    time: "토 11:00 - 13:00",
    level: "초급",
    difficulty: 2,
    max: 10,
    current: 9,
    weeklyHours: 2.0,
    description: "지브리 애니메이션과 명작 영화 OST를 피아노 독주곡으로 편곡하여 연주하는 클래스"
  },
  {
    id: 5,
    title: "베토벤 클래식 소나타 정복",
    instructor: "루트비히 판 베토벤",
    time: "화/목 15:00 - 16:30",
    level: "고급",
    difficulty: 4,
    max: 4,
    current: 2,
    weeklyHours: 3.0,
    description: "월광, 비창 소나타 등 베토벤 중기 걸작들의 입체적 타건과 템포 제어 학습"
  },
  {
    id: 6,
    title: "모차르트 클래식 소나티네 입문",
    instructor: "볼프강 아마데우스 모차르트",
    time: "월/수 10:00 - 11:30",
    level: "초급",
    difficulty: 1,
    max: 6,
    current: 1,
    weeklyHours: 3.0,
    description: "정확한 터치와 맑은 음색, 모차르트 특유의 경쾌하고 고전적인 악구 해석법 습득"
  }
];

const STORAGE_KEYS = {
  CLASSES: 'piano_classes',
  ENROLLMENTS: 'my_enrollments'
};

const MAX_ENROLLMENT_LIMIT = 3; // 수강생 1인당 최대 수강 가능 수

// ==========================================
// [2] Mock API Service (가상 API 통신 레이어)
// ==========================================
class APIService {
  // 인위적 지연을 유발하는 헬퍼 함수 (서버 네트워크 지연 시뮬레이션)
  static #delay(ms = 350) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  // 로컬 스토리지 안전 데이터 로딩
  static #safeGetItem(key, fallbackValue) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : fallbackValue;
    } catch (e) {
      console.error(`LocalStorage 읽기 오류 (Key: ${key}). 기본 데이터로 복구합니다.`, e);
      return fallbackValue;
    }
  }

  // 로컬 스토리지 데이터 저장
  static #safeSetItem(key, data) {
    try {
      localStorage.setItem(key, JSON.stringify(data));
    } catch (e) {
      console.error(`LocalStorage 저장 오류 (Key: ${key})`, e);
      throw new Error("브라우저 저장 공간이 가득 찼거나 차단되었습니다.");
    }
  }

  // 강의 목록 조회 API
  static async fetchClasses() {
    await this.#delay();
    let classes = this.#safeGetItem(STORAGE_KEYS.CLASSES, null);
    
    // 데이터가 아예 없는 최초 기동 시 더미 데이터로 세팅
    if (!classes || classes.length === 0) {
      classes = [...DEFAULT_PIANO_CLASSES];
      this.#safeSetItem(STORAGE_KEYS.CLASSES, classes);
    }
    return classes;
  }

  // 내가 신청한 수강 목록 (ID 배열) 조회 API
  static async fetchEnrollments() {
    await this.#delay();
    return this.#safeGetItem(STORAGE_KEYS.ENROLLMENTS, []);
  }

  // 수강 신청 API
  static async requestEnroll(classId) {
    await this.#delay(450); // 수강 신청 시에는 정밀 예외 처리를 위해 약간 더 딜레이 부여
    
    const classes = this.#safeGetItem(STORAGE_KEYS.CLASSES, []);
    const enrollments = this.#safeGetItem(STORAGE_KEYS.ENROLLMENTS, []);
    
    // 예외 검증 (1): 중복 등록 체크
    if (enrollments.includes(classId)) {
      throw new Error("이미 수강신청을 완료한 클래스입니다.");
    }

    // 예외 검증 (2): 최대 수강 과목 초과 체크
    if (enrollments.length >= MAX_ENROLLMENT_LIMIT) {
      throw new Error(`동시 수강신청은 최대 ${MAX_ENROLLMENT_LIMIT}개 과목까지만 허용됩니다.`);
    }

    // 예외 검증 (3): 해당 강의 정보 찾기
    const targetClass = classes.find(c => c.id === classId);
    if (!targetClass) {
      throw new Error("유효하지 않은 강의 정보입니다.");
    }

    // 예외 검증 (4): 정원 마감 체크
    if (targetClass.current >= targetClass.max) {
      throw new Error("선택하신 클래스는 이미 정원이 마감되었습니다.");
    }

    // 통과 시 가상 트랜잭션 수행 (메모리 갱신 후 LocalStorage 커밋)
    targetClass.current += 1;
    enrollments.push(classId);

    this.#safeSetItem(STORAGE_KEYS.CLASSES, classes);
    this.#safeSetItem(STORAGE_KEYS.ENROLLMENTS, enrollments);

    return { classes, enrollments, enrolledClass: targetClass };
  }

  // 수강 취소 API
  static async requestCancel(classId) {
    await this.#delay(350);
    
    const classes = this.#safeGetItem(STORAGE_KEYS.CLASSES, []);
    const enrollments = this.#safeGetItem(STORAGE_KEYS.ENROLLMENTS, []);

    // 예외 검증: 신청 여부 확인
    if (!enrollments.includes(classId)) {
      throw new Error("수강 신청 이력에 존재하지 않는 강의입니다.");
    }

    // 통과 시 가상 트랜잭션 수행 (메모리 차감 및 ID 배열 삭제)
    const targetClass = classes.find(c => c.id === classId);
    if (targetClass) {
      targetClass.current = Math.max(0, targetClass.current - 1);
    }

    const updatedEnrollments = enrollments.filter(id => id !== classId);

    this.#safeSetItem(STORAGE_KEYS.CLASSES, classes);
    this.#safeSetItem(STORAGE_KEYS.ENROLLMENTS, updatedEnrollments);

    return { classes, enrollments: updatedEnrollments, cancelledClass: targetClass };
  }

  // 데이터베이스 전면 초기화 리셋 API
  static async requestReset() {
    await this.#delay(500);
    this.#safeSetItem(STORAGE_KEYS.CLASSES, DEFAULT_PIANO_CLASSES);
    this.#safeSetItem(STORAGE_KEYS.ENROLLMENTS, []);
    return { classes: DEFAULT_PIANO_CLASSES, enrollments: [] };
  }
}

// ==========================================
// [3] App State Management (클라이언트 상태 관리)
// ==========================================
const AppState = {
  classes: [],          // 실시간 수강신청 클래스 목록 배열
  enrollments: [],      // 신청한 클래스 ID 목록 배열
  filterLevel: 'all',   // 현재 활성화된 필터 탭 ('all', '초급', '중급', '고급')
  searchQuery: '',      // 현재 검색 쿼리 문자열

  // 동적 상태 조건 필터링을 거친 클래스 리스트 반환
  getFilteredClasses() {
    return this.classes.filter(cls => {
      // 1. 레벨 필터링
      const matchesLevel = this.filterLevel === 'all' || cls.level === this.filterLevel;
      
      // 2. 검색 쿼리 필터링 (강의명 또는 강사 이름 기준)
      const matchesSearch = this.searchQuery === '' || 
        cls.title.toLowerCase().includes(this.searchQuery.toLowerCase()) ||
        cls.instructor.toLowerCase().includes(this.searchQuery.toLowerCase());
        
      return matchesLevel && matchesSearch;
    });
  }
};

// ==========================================
// [4] DOM Elements Reference (대상 노드 캐싱)
// ==========================================
const DOM = {
  classList: document.getElementById('class-list-container'),
  enrollmentList: document.getElementById('enrollment-list-container'),
  classesCount: document.getElementById('classes-count'),
  enrollmentCount: document.getElementById('enrollment-count'),
  limitGauge: document.getElementById('limit-gauge'),
  totalHours: document.getElementById('total-hours-value'),
  searchInput: document.getElementById('search-input'),
  filterTabs: document.getElementById('filter-tabs'),
  resetDbBtn: document.getElementById('reset-db-btn'),
  loadingOverlay: document.getElementById('loading-overlay'),
  toastContainer: document.getElementById('toast-container'),
  clearCacheLink: document.getElementById('clear-cache-link')
};

// ==========================================
// [5] UI Component Renderers (부분 렌더링 모듈)
// ==========================================

// 가상 딜레이 동안 화면 흐림 로딩 인디케이터 제어
function toggleLoading(show) {
  if (show) {
    DOM.loadingOverlay.classList.add('active');
  } else {
    DOM.loadingOverlay.classList.remove('active');
  }
}

// 프리미엄 맞춤형 토스트 알림창 소환 모듈
function showToast(title, message, type = 'info') {
  const toastId = `toast-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
  
  // 타입별 적합한 SVG 실루엣 추출
  let iconSvg = '';
  if (type === 'success') {
    iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/></svg>`;
  } else if (type === 'danger') {
    iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z"/></svg>`;
  } else {
    iconSvg = `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 16h-2v-6h2v6zm0-8h-2V8h2v2z"/></svg>`;
  }

  const toastHtml = `
    <div class="toast ${type}" id="${toastId}">
      <div class="toast-icon ${type}">
        ${iconSvg}
      </div>
      <div class="toast-content">
        <div class="toast-title">${title}</div>
        <div class="toast-message">${message}</div>
      </div>
      <button class="toast-close" onclick="this.parentElement.remove()" aria-label="닫기">
        <svg viewBox="0 0 24 24" width="16" height="16"><path d="M19 6.41L17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"/></svg>
      </button>
    </div>
  `;

  DOM.toastContainer.insertAdjacentHTML('beforeend', toastHtml);

  // 3.5초 뒤 자동 소멸 (트랜지션 포함)
  setTimeout(() => {
    const el = document.getElementById(toastId);
    if (el) {
      el.style.opacity = '0';
      el.style.transform = 'translateX(100%)';
      setTimeout(() => el.remove(), 300);
    }
  }, 3500);
}

// 1. 왼쪽 메인: 강의 카드 그리드 동적 렌더링
function renderClasses() {
  const filtered = AppState.getFilteredClasses();
  DOM.classesCount.textContent = filtered.length;

  if (filtered.length === 0) {
    DOM.classList.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="50" height="50">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 16h-2v-2h2v2zm0-4h-2V7h2v7z"/>
        </svg>
        <h3>일치하는 클래스가 없습니다</h3>
        <p>검색어를 변경하거나 다른 레벨의 탭을 선택해 주십시오.</p>
      </div>
    `;
    return;
  }

  // 배열 요소를 순회하며 프리미엄 마크업 생성
  DOM.classList.innerHTML = filtered.map(cls => {
    const isEnrolled = AppState.enrollments.includes(cls.id);
    const isClosed = cls.current >= cls.max;
    
    // 강의별 난이도 도트 인디케이터 생성
    const difficultyHtml = Array.from({ length: 5 }, (_, i) => 
      `<div class="key-dot ${i < cls.difficulty ? 'filled' : ''}"></div>`
    ).join('');

    // 수강상태별 수강 버튼 분기 제어
    let buttonHtml = '';
    let cardStateClass = '';

    if (isEnrolled) {
      cardStateClass = 'enrolled';
      buttonHtml = `
        <button class="action-btn btn-enrolled" aria-label="${cls.title} 수강신청 완료">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.42z"/></svg>
          신청 완료
        </button>
      `;
    } else if (isClosed) {
      cardStateClass = 'closed';
      buttonHtml = `
        <button class="action-btn btn-closed" disabled aria-label="${cls.title} 정원 마감">
          신청 마감
        </button>
      `;
    } else {
      buttonHtml = `
        <button class="action-btn btn-register" data-enroll-id="${cls.id}" aria-label="${cls.title} 수강신청하기">
          수강 신청
        </button>
      `;
    }

    // 난이도별 레벨 테그 스타일링
    let levelTagClass = 'basic';
    if (cls.level === '중급') levelTagClass = 'middle';
    if (cls.level === '고급') levelTagClass = 'expert';

    // 잔여 정원 계산 및 백분율 진척도
    const fillPercent = (cls.current / cls.max) * 100;

    return `
      <article class="class-card ${cardStateClass}" data-class-id="${cls.id}">
        <!-- 상단 헤더: 난이도 도트 및 레벨 태그 -->
        <div class="card-header">
          <div class="difficulty-indicator" title="강의 난이도: 5점 만점 중 ${cls.difficulty}점">
            ${difficultyHtml}
          </div>
          <span class="level-tag ${levelTagClass}">${cls.level}</span>
        </div>

        <!-- 강의명 및 강사 -->
        <div class="card-title-block">
          <h3 class="card-title">${cls.title}</h3>
          <span class="card-instructor">${cls.instructor}</span>
        </div>

        <!-- 강의 설명 -->
        <p class="card-description">${cls.description}</p>

        <!-- 핵심 정보 메타 카드 -->
        <div class="card-meta">
          <div class="meta-item">
            <!-- 시간 아이콘 -->
            <svg viewBox="0 0 24 24" width="14" height="14"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-7-3.58-7-8s2.58-8 7-8 7 3.58 7 8-2.58 8-7 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
            <span>${cls.time} (주 ${cls.weeklyHours}시간)</span>
          </div>
        </div>

        <!-- 실시간 정원 진척 표시기 -->
        <div class="seat-status-container">
          <div class="seat-status-header">
            <span>모집 현황</span>
            <span class="seat-numbers">
              <span class="current">${cls.current}</span> / <span class="max">${cls.max}명</span>
            </span>
          </div>
          <div class="seat-progress-bar">
            <div class="seat-progress-fill" style="width: ${fillPercent}%;"></div>
          </div>
        </div>

        <!-- 행동 제어 버튼 -->
        ${buttonHtml}
      </article>
    `;
  }).join('');
}

// 2. 오른쪽 사이드: 내 신청목록 및 통계현황판 동적 렌더링
function renderEnrollments() {
  const enrolledClasses = AppState.classes.filter(cls => AppState.enrollments.includes(cls.id));
  const count = enrolledClasses.length;

  // (1) 지표 카운트 및 게이지 업데이트
  DOM.enrollmentCount.textContent = count;
  const gaugePercent = (count / MAX_ENROLLMENT_LIMIT) * 100;
  DOM.limitGauge.style.width = `${gaugePercent}%`;
  
  if (count >= MAX_ENROLLMENT_LIMIT) {
    DOM.limitGauge.classList.add('warning');
  } else {
    DOM.limitGauge.classList.remove('warning');
  }

  // (2) 주당 레슨 시간 총합 합산
  const totalHours = enrolledClasses.reduce((sum, cls) => sum + cls.weeklyHours, 0);
  DOM.totalHours.textContent = `주당 ${totalHours.toFixed(1)}시간`;

  // (3) 내 신청 리스트 카드 생성
  if (enrolledClasses.length === 0) {
    DOM.enrollmentList.innerHTML = `
      <div class="enrollment-empty">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="40" height="40">
          <path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
        </svg>
        <span>신청한 강의가 없습니다.</span>
        <span style="font-size: 0.75rem; opacity: 0.6;">왼쪽 강의 목록에서 마음에 드는 클래스를 선택해 주세요!</span>
      </div>
    `;
    return;
  }

  DOM.enrollmentList.innerHTML = enrolledClasses.map(cls => `
    <article class="enrollment-card">
      <div class="enrollment-info">
        <h4 class="enrollment-title" title="${cls.title}">${cls.title}</h4>
        <span class="enrollment-instructor">${cls.instructor}</span>
      </div>
      <div class="enrollment-time">
        <svg viewBox="0 0 24 24" width="12" height="12"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-7-3.58-7-8s2.58-8 7-8 7 3.58 7 8-2.58 8-7 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z"/></svg>
        <span>${cls.time}</span>
      </div>
      <button class="btn-cancel" data-cancel-id="${cls.id}" aria-label="${cls.title} 수강신청 취소">
        수강 취소
      </button>
    </article>
  `).join('');
}

// 전체 어플리케이션 조화 렌더링
function renderApp() {
  renderClasses();
  renderEnrollments();
}

// ==========================================
// [6] Event Handlers (동작 바인딩 및 예외 대응)
// ==========================================

// 초기 어플리케이션 부팅 루틴
async function initApp() {
  try {
    toggleLoading(true);
    
    // API 레이어를 통해 클래스 및 수강신청 내역 조회 병렬 비동기 처리
    const [classes, enrollments] = await Promise.all([
      APIService.fetchClasses(),
      APIService.fetchEnrollments()
    ]);

    // 상태 매핑
    AppState.classes = classes;
    AppState.enrollments = enrollments;

    // 렌더링
    renderApp();
    
    showToast("조율 완료", "아르페지오 학원의 최신 수강 정원이 동기화되었습니다.", "success");
  } catch (err) {
    console.error(err);
    showToast("로딩 실패", "수강 데이터를 가져오는 중 예외가 발생했습니다.", "danger");
  } finally {
    toggleLoading(false);
  }
}

// 수강 신청 실행 코어 액션
async function handleEnroll(classId) {
  try {
    toggleLoading(true);
    
    // API 트랜잭션 요청 호출
    const response = await APIService.requestEnroll(classId);
    
    // 응답 완료 시 상태 갱신
    AppState.classes = response.classes;
    AppState.enrollments = response.enrollments;

    // 부분 렌더링 동기화
    renderApp();
    
    showToast("수강신청 완료", `[${response.enrolledClass.title}] 과목이 정상적으로 접수되었습니다.`, "success");
  } catch (err) {
    showToast("신청 제한", err.message, "danger");
  } finally {
    toggleLoading(false);
  }
}

// 수강 취소 실행 코어 액션
async function handleCancel(classId) {
  try {
    toggleLoading(true);
    
    const response = await APIService.requestCancel(classId);
    
    AppState.classes = response.classes;
    AppState.enrollments = response.enrollments;

    renderApp();
    
    showToast("수강취소 완료", `[${response.cancelledClass.title}] 수강 신청이 안전하게 취소되었습니다.`, "info");
  } catch (err) {
    showToast("취소 실패", err.message, "danger");
  } finally {
    toggleLoading(false);
  }
}

// 강의 데이터베이스 완전 리셋 액션
async function handleReset() {
  try {
    toggleLoading(true);
    
    const response = await APIService.requestReset();
    
    AppState.classes = response.classes;
    AppState.enrollments = response.enrollments;
    AppState.filterLevel = 'all';
    AppState.searchQuery = '';
    
    // 필터 UI 버튼들 초기화
    document.querySelectorAll('.filter-btn').forEach(btn => {
      if (btn.getAttribute('data-level') === 'all') {
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
      } else {
        btn.classList.remove('active');
        btn.setAttribute('aria-selected', 'false');
      }
    });
    
    DOM.searchInput.value = '';

    renderApp();
    
    showToast("리셋 완료", "학원 수강 정보가 기본 설정 상태로 전면 복구되었습니다.", "success");
  } catch (err) {
    showToast("리셋 오류", err.message, "danger");
  } finally {
    toggleLoading(false);
  }
}

// ==========================================
// [7] Event Listeners Registration (리스너 바인딩)
// ==========================================

// 1. 이벤트 위임(Event Delegation)을 통한 수강신청 버튼 리스너 바인딩
DOM.classList.addEventListener('click', (e) => {
  const enrollBtn = e.target.closest('[data-enroll-id]');
  if (enrollBtn) {
    const classId = parseInt(enrollBtn.getAttribute('data-enroll-id'), 10);
    handleEnroll(classId);
  }
});

// 2. 이벤트 위임을 통한 수강취소 버튼 리스너 바인딩
DOM.enrollmentList.addEventListener('click', (e) => {
  const cancelBtn = e.target.closest('[data-cancel-id]');
  if (cancelBtn) {
    const classId = parseInt(cancelBtn.getAttribute('data-cancel-id'), 10);
    handleCancel(classId);
  }
});

// 3. 레벨 필터링 탭 그룹 바인딩
DOM.filterTabs.addEventListener('click', (e) => {
  const tab = e.target.closest('.filter-btn');
  if (!tab) return;

  // 활성 탭 갱신 및 UI 전환
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.remove('active');
    btn.setAttribute('aria-selected', 'false');
  });
  
  tab.classList.add('active');
  tab.setAttribute('aria-selected', 'true');

  // 상태 변경 후 클래스 리스트 부분 업데이트
  AppState.filterLevel = tab.getAttribute('data-level');
  renderClasses();
});

// 4. 검색창 실시간 입력 쿼리 필터 연동
DOM.searchInput.addEventListener('input', (e) => {
  AppState.searchQuery = e.target.value.trim();
  renderClasses();
});

// 5. 전면 초기화 리셋 버튼 연동
DOM.resetDbBtn.addEventListener('click', () => {
  if (confirm("정말로 수강신청 내역을 모두 취소하고 클래스 모집 데이터를 최초 기본 상태로 리셋하시겠습니까?")) {
    handleReset();
  }
});

// 6. 하단 캐시 리셋 동작 연동
DOM.clearCacheLink.addEventListener('click', (e) => {
  e.preventDefault();
  if (confirm("브라우저의 LocalStorage 아르페지오 학원 관련 저장소를 깨끗이 정리하시겠습니까?")) {
    localStorage.removeItem(STORAGE_KEYS.CLASSES);
    localStorage.removeItem(STORAGE_KEYS.ENROLLMENTS);
    initApp();
  }
});

// 7. 웹페이지 초기화 기동
document.addEventListener('DOMContentLoaded', initApp);
