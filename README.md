# 거리 측정기

OpenStreetMap Nominatim API로 출발지와 도착지를 조회하고 두 지점의 직선 거리를 계산하는 정적 웹앱입니다.

## 사용 방법

1. `index.html`을 브라우저에서 엽니다.
2. 출발지와 도착지를 입력합니다.
3. 검색 결과에서 실제 장소를 각각 선택합니다.
4. `총거리 계산`을 누릅니다.
5. `지도에서 보기`를 누르면 OpenStreetMap 길찾기 화면으로 이동합니다.

## Netlify 배포

이 프로젝트는 빌드 단계가 없는 정적 사이트입니다.

- Build command: 비워두기
- Publish directory: `.`

`netlify.toml`이 포함되어 있어서 Git 저장소를 Netlify에 연결하면 같은 설정으로 배포할 수 있습니다.

## 참고

현재 총거리는 도로 주행거리가 아니라 위도와 경도 기준의 직선 거리입니다. 지도 링크는 OpenStreetMap 길찾기 화면으로 연결됩니다.
