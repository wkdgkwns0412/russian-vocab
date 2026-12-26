# 러시아어 빈도 단어장

러시아어 단어 1,350개를 빈도순으로 외우는 한국어 단어장입니다. 강세, 발음, 예문, 격변화표, 카드, 즐겨찾기가 있습니다.

## 웹앱 (GitHub Pages)

1. 저장소 **Settings → Pages**에서 Source는 `Deploy from a branch`, Branch는 `main`, 폴더는 `/docs`로 고르고 저장합니다.
2. 아이폰 사파리로 Pages 주소를 열고 **공유 → 홈 화면에 추가**를 누릅니다.
3. 홈 화면 아이콘으로 열어 **내려받기**를 누르면 인터넷 없이도 쓸 수 있습니다.

## 아이폰 앱 (.ipa)

**Releases**의 `RussianVocab.ipa`는 서명이 없는 파일이라 SideStore 같은 프로그램으로 설치해야 합니다. Xcode에서는 `ios/RussianVocab.xcodeproj`를 열면 됩니다.

## 고치기

`docs/`가 앱 본체이고, 웹앱과 아이폰 앱이 함께 씁니다. `docs/`를 고친 뒤에는 `python3 build.py`를 실행하세요.

## 출처와 라이선스

단어와 변화형, 빈도 자료: [OpenRussian](https://en.openrussian.org), [wordfreq](https://github.com/rspeer/wordfreq), [FrequencyWords](https://github.com/hermitdave/FrequencyWords). 한국어 뜻을 새로 달고 일부 변화형을 고쳤습니다. 단어 자료는 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)을 따릅니다. 발음은 합성 음성입니다. 글꼴 라이선스는 `docs/fonts/`에 있습니다.
