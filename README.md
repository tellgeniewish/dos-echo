# DOS-ECHO

## 파일 구성
- `index.html`: 페이지 구조와 고정 GitHub Pages 링크
- `style.css`: DOS 블루 화면, 반응형 헤더/푸터, CRT 스캔라인과 노이즈
- `script.js`: 인트로 애니메이션, 한글 IME 입력, 문자 실루엣 기반 모자이크, 타자음, 크기 조절

## 적용 방법
기존 GitHub Pages 저장소의 `index.html`, `style.css`, `script.js`를 교체하고 **`fonts` 폴더도 함께 올리세요.** 상단 링크는 `https://tellgeniewish.github.io/dos-echo/`로 고정되어 새 탭에서 열립니다.

## 반응형 헤더
넓은 화면에서는 세 문구를 한 줄에 유지합니다. 좁은 화면에서는 `SYSTEM 2027`과 `초기화면`을 첫 줄에, 전체 주소를 둘째 줄에 배치해 주소가 중간에서 잘리지 않도록 했습니다. 푸터의 크기 조절과 연도 표기도 유지됩니다.

## 문자 모자이크
Galmuri11 비트맵 폰트(OFL, `fonts/LICENSE.txt`)의 픽셀 하나를 작은 문자 하나로 바꿔 큰 글자를 만듭니다. 화면 가로를 꽉 채우고, 길면 줄바꿈합니다. `script.js` 상단의 `MAX_HEIGHT_RATIO`, `MIN_CELL`, `LETTER_GAP`으로 조절할 수 있습니다.

## 인트로, 입력, 소리
`READY.`가 세 번 깜빡이고 `HELLO, WORLD!!`가 타이핑된 뒤, 아랫줄 커서가 세 번 깜빡이고 환영 문구가 타이핑됩니다. 3초 후 입력 프롬프트로 스크롤됩니다. 타자음은 키를 누를 때마다 나며, 브라우저 정책상 인트로 중의 소리는 방문자가 화면을 한 번 클릭하거나 키를 누른 뒤부터 납니다.

환영문은 IBM VGA 폰트(`fonts/LICENSE-DosVGA.txt`)와 약한 번짐 효과를 사용합니다. `+ / −`는 입력 중인 줄에만 적용됩니다.
