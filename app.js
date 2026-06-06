const NOMINATIM_ENDPOINT = "https://nominatim.openstreetmap.org/search";
const SEARCH_DELAY = 850;

const fields = {
  start: createPlaceField("start"),
  end: createPlaceField("end"),
};

const form = document.querySelector("#distance-form");
const statusEl = document.querySelector("#status");
const distanceOutput = document.querySelector("#distance-output");
const mapLink = document.querySelector("#map-link");
const cache = new Map();

Object.values(fields).forEach(setupAutocomplete);
form.addEventListener("submit", handleSubmit);
document.addEventListener("click", closeResultsOnOutsideClick);

function createPlaceField(name) {
  return {
    name,
    input: document.querySelector(`#${name}-input`),
    results: document.querySelector(`#${name}-results`),
    selected: null,
    timer: null,
    requestId: 0,
  };
}

function setupAutocomplete(field) {
  field.input.addEventListener("input", () => {
    field.selected = null;
    hideMapLink();
    scheduleSearch(field);
  });

  field.input.addEventListener("focus", () => {
    if (field.results.children.length) {
      field.results.classList.add("open");
    }
  });
}

function scheduleSearch(field) {
  window.clearTimeout(field.timer);
  const query = field.input.value.trim();

  if (query.length < 2) {
    renderResults(field, []);
    setStatus("");
    return;
  }

  field.timer = window.setTimeout(() => searchPlaces(field, query), SEARCH_DELAY);
}

async function searchPlaces(field, query) {
  const requestId = ++field.requestId;
  setStatus("장소를 조회하는 중입니다...");

  try {
    const places = await fetchPlaces(query);
    if (requestId !== field.requestId) return;

    renderResults(field, places);
    setStatus(places.length ? "검색 결과에서 장소를 선택하세요." : "조회된 장소가 없습니다.", !places.length);
  } catch (error) {
    if (requestId !== field.requestId) return;
    renderResults(field, []);
    setStatus(error.message, true);
  }
}

async function fetchPlaces(query) {
  const cacheKey = query.toLowerCase();
  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  const params = new URLSearchParams({
    q: query,
    format: "jsonv2",
    addressdetails: "1",
    limit: "6",
    "accept-language": "ko,en",
  });

  const response = await fetch(`${NOMINATIM_ENDPOINT}?${params.toString()}`);
  if (!response.ok) {
    throw new Error("장소 조회에 실패했습니다. 잠시 후 다시 시도하세요.");
  }

  const places = await response.json();
  cache.set(cacheKey, places);
  return places;
}

function renderResults(field, places) {
  field.results.replaceChildren();
  field.results.classList.toggle("open", places.length > 0);

  places.forEach((place) => {
    const option = document.createElement("button");
    option.type = "button";
    option.className = "result-option";
    option.setAttribute("role", "option");

    const title = document.createElement("span");
    title.className = "result-title";
    title.textContent = getPlaceTitle(place);

    const meta = document.createElement("span");
    meta.className = "result-meta";
    meta.textContent = place.display_name;

    option.append(title, meta);
    option.addEventListener("click", () => selectPlace(field, place));
    field.results.append(option);
  });
}

function selectPlace(field, place) {
  field.selected = normalizePlace(place);
  field.input.value = place.display_name;
  field.results.classList.remove("open");
  setStatus(`${field.name === "start" ? "출발지" : "도착지"}가 선택되었습니다.`);
  hideMapLink();
}

function normalizePlace(place) {
  return {
    name: place.display_name,
    lat: Number(place.lat),
    lon: Number(place.lon),
  };
}

function getPlaceTitle(place) {
  return place.name || place.display_name.split(",")[0] || "이름 없는 장소";
}

function handleSubmit(event) {
  event.preventDefault();

  const start = fields.start.selected;
  const end = fields.end.selected;

  if (!start || !end) {
    setStatus("출발지와 도착지를 검색 결과에서 모두 선택해야 합니다.", true);
    distanceOutput.textContent = "장소 선택 필요";
    hideMapLink();
    return;
  }

  const distanceKm = calculateDistanceKm(start, end);
  distanceOutput.textContent = formatDistance(distanceKm);
  mapLink.href = createMapLink(start, end);
  mapLink.classList.remove("hidden");
  setStatus("두 지점의 직선 거리를 계산했습니다.");
}

function calculateDistanceKm(start, end) {
  const earthRadiusKm = 6371.0088;
  const dLat = toRadians(end.lat - start.lat);
  const dLon = toRadians(end.lon - start.lon);
  const startLat = toRadians(start.lat);
  const endLat = toRadians(end.lat);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(startLat) * Math.cos(endLat) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return earthRadiusKm * c;
}

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

function formatDistance(distanceKm) {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000).toLocaleString("ko-KR")} m`;
  }

  return `${distanceKm.toLocaleString("ko-KR", {
    maximumFractionDigits: distanceKm >= 100 ? 1 : 2,
  })} km`;
}

function createMapLink(start, end) {
  const route = `${start.lat},${start.lon};${end.lat},${end.lon}`;
  const params = new URLSearchParams({
    engine: "fossgis_osrm_car",
    route,
  });

  return `https://www.openstreetmap.org/directions?${params.toString()}`;
}

function hideMapLink() {
  mapLink.classList.add("hidden");
  mapLink.removeAttribute("href");
}

function closeResultsOnOutsideClick(event) {
  Object.values(fields).forEach((field) => {
    if (!field.input.contains(event.target) && !field.results.contains(event.target)) {
      field.results.classList.remove("open");
    }
  });
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.classList.toggle("error", isError);
}
