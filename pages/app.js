/* 페이지: 플러스원(pages/g1thxb/index.html)   만든 사람: 임재우(g1thxb)
   맡은 기능: 플러스원 페이지(kakao developers 플랫폼 키: JavaScript 키, Default JS KEY)
   수업 밖 문법: 없음(있으면 그 줄 위에 // 출처: 주석)
   생성형 AI 사용 기록: 없음 / 있으면 내 사이트 README.md의 생성형 AI 사용 내역에 */

// 동적 script 로딩 사용
let map = null;
let ps = null;
let markers = [];

// app.js : 키가 필요한 API를 불러와 결과 칸에 넣기(4단계). 주석을 따라 여러분이 채웁니다
async function loadPlusOne() {
  const result = document.getElementById("result");
  const key = getKey("KAKAO_JS_KEY");   // 내 폴더 keys.js의 키(내 API의 키 이름으로 바꿈. 대문자와 밑줄, _KEY로 끝냄)
  if (key === "") {
    setState(result, "error", "이 폴더의 keys.js에 KAKAO_JS_KEY가 없습니다");
    return;
  }
  setState(result, "loading", "불러오는 중입니다.");
  try {
    // 1. 주소 조립: 키는 위의 key를 넣고(공공데이터포털은 Encoding 키 그대로), 입력값은 encodeURIComponent로 감쌉니다.
    //    예(공공데이터포털 TourAPI 대전 관광지, 요청 값은 활용가이드 최신판에서 확인):
    //    const url = "https://apis.data.go.kr/B551011/KorService2/areaBasedList2?serviceKey=" + key +
    //      "&MobileOS=ETC&MobileApp=Web&_type=json&numOfRows=10&pageNo=1&areaCode=3";
    // 2. 불러오기: const data = await fetchJSON(url);  (XML만 주는 API는 fetchXML(url, "item"))
    await loadKaKaoSdk(key);
    initMap();
    bindEvents();

    // 3. 응답 경로 찾기: console.log(data)로 펼쳐 보며 화면에 쓸 값의 경로를 찾습니다(예: data.response.body.items.item).
    // 4. 화면에 넣기: setState(result, "done", "") 뒤 값을 result에 넣습니다(HTML로 넣을 때는 escapeHTML).
    //    0건이면 setState(result, "empty", "찾은 결과가 없습니다.")
    searchTheaterAndFood();
    setState(result, "empty", "아직 만들지 않았습니다(app.js의 4단계 주석을 따라 채웁니다).");   // 다 만들면 이 줄을 지움
  } catch (err) {
    setState(result, "error", "불러오지 못했습니다(" + err.message + ")");
  }
}

function loadKaKaoSdk(key) {
  return new Promise((resolve, reject) => {
    // 출처: Kakao Maps JavaScript SDK 공식 가이드
    const script = document.createElement("script");
    script.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" + encodeURIComponent(key) + "&libraries=services&autoload=false";
    script.onload = () => {
      kakao.maps.load(() => resolve());
    };
    script.onerror = () => {
      reject(new Error("카카오맵 SDK 로드 실패: 키 값과 Web 도메인 등록을 확인하세요"));
    };
    document.head.appendChild(script);
  });
}

function initMap() {
  const container = document.getElementById("map");
  // Kakao Maps JavaScript SDK 공식 가이드 (지도 및 Places 생성)
  map = new kakao.maps.Map(container, {
    center: new kakao.maps.LatLng(37.5298, 126.9647),
    level: 4,
  });
  ps = new kakao.maps.services.Places();
}

function bindEvents() {
  const form = document.getElementById("search-form");
  const input = document.getElementById("q");

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    searchTheaterAndFood();
  });

  document.querySelectorAll(".preset-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      input.value = btn.dataset.theater;
      searchTheaterAndFood();
    });
  });
}

function searchTheaterAndFood() {
  const result = document.getElementById("result");
  const keyword = document.getElementById("q").value.trim();

  if (keyword === "") {
    result.innerHTML = "";
    setState(result, "error", "영화관 이름을 입력해 주세요.");
    return;
  }

  setState(result, "loading", "영화관과 주변 맛집을 찾는 중입니다.");

  // Kakao Maps JavaScript SDK Places 키워드·카테고리 검색 가이드
  ps.keywordSearch(keyword, (data, status) => {
    if (status === kakao.maps.services.Status.ZERO_RESULT || !data || data.length === 0) {
      clearMarkers();
      result.innerHTML = "";
      setState(result, "empty", "찾은 영화관 결과가 없습니다.");
      return;
    }
    if (status !== kakao.maps.services.Status.OK) {
      clearMarkers();
      result.innerHTML = "";
      setState(result, "error", "영화관 검색에 실패했습니다(" + status + ")");
      return;
    }

    const theater = data[0];
    const center = new kakao.maps.LatLng(theater.y, theater.x);
    map.setCenter(center);

    ps.categorySearch("FD6", (places, catStatus) => {
      if (catStatus === kakao.maps.services.Status.ZERO_RESULT || !places || places.length === 0) {
        clearMarkers();
        addMarker(center);
        result.innerHTML = "";
        setState(result, "empty", "반경 500m 이내에 찾은 맛집 결과가 없습니다.");
        return;
      }
      if (catStatus !== kakao.maps.services.Status.OK) {
        clearMarkers();
        result.innerHTML = "";
        setState(result, "error", "주변 맛집 조회에 실패했습니다(" + catStatus + ")");
        return;
      }

      setState(result, "done", "");
      renderPlaces(places, center);
    }, {
      location: center,
      radius: 500,
      sort: kakao.maps.services.SortBy.DISTANCE,
    });
  });
}

function clearMarkers() {
  markers.forEach((m) => m.setMap(null));
  markers = [];
}

function addMarker(position) {
  const marker = new kakao.maps.Marker({ map, position });
  markers.push(marker);
}

function renderPlaces(places, theaterCenter) {
  clearMarkers();
  addMarker(theaterCenter);

  const cards = places.map((place) => {
    const pos = new kakao.maps.LatLng(place.y, place.x);
    addMarker(pos);

    const category = String(place.category_name || "").split(" > ").pop() || "음식점";
    const address = String(place.road_address_name || place.address_name || "주소 정보 없음");
    const phone = String(place.phone || "전화번호 없음");
    const distance = String(place.distance || "-");
    const rawUrl = String(place.place_url || "");
    const safeUrl = /^https?:\/\//.test(rawUrl) ? escapeHTML(rawUrl) : "#";

    return `
      <article class="place-card">
        <span class="place-badge">도보 약 ${escapeHTML(distance)}m</span>
        <h2>${escapeHTML(String(place.place_name || ""))}</h2>
        <p class="place-meta">분류: ${escapeHTML(category)}</p>
        <p class="place-meta">주소: ${escapeHTML(address)}</p>
        <p class="place-meta">전화: ${escapeHTML(phone)}</p>
        <a class="place-link" href="${safeUrl}" target="_blank" rel="noopener noreferrer">카카오맵에서 상세 보기 →</a>
      </article>
    `;
  }).join("");

  document.getElementById("result").innerHTML = `<div class="place-grid">${cards}</div>`;
}
loadPlusOne();