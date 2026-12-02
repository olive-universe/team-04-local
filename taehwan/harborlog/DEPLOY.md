# 하버로그 배포 안내

이 폴더의 서버(`serve.js`)는 외부 패키지 없이 Node.js만으로 돌아갑니다.
대기자·문의 데이터는 파일(`data/*.jsonl`)에 저장되므로 **영구 저장소(디스크)** 가 꼭 필요합니다.

## 0. 먼저 알아 둘 것

| 항목 | 내용 |
|---|---|
| 필수 환경변수 | `ADMIN_PASSWORD` (관리자 비밀번호. **운영 모드에서는 12자 이상**이어야 서버가 시작됩니다. 길고 추측하기 어려운 값으로) |
| 선택 환경변수 | `DATA_DIR` (데이터 저장 경로, Docker에서는 `/data`), `PORT`, `HOST`, `TRUSTED_PROXY_IPS` (신뢰하는 역방향 프록시의 연결 IP 목록) |
| 서버 위치 | 아직 미정입니다. 실제 호스팅 업체와 위치를 확정한 뒤 처리방침을 수정하고 법률 검토를 받으세요. |
| 인스턴스 수 | 관리자 로그인 세션이 메모리에 있어 서버는 **1대만** 돌려야 합니다. |
| 백업 | `data/` 폴더에 개인정보가 있습니다. 접근 제한, 암호화, 보관 기간, 만료 데이터 삭제와 복구 점검 방법을 정한 뒤 백업하세요. |

서버는 대기자 정보를 등록 1년 후, 완료 처리한 문의를 완료 1년 후 시작 시와 이후 매일 삭제합니다. 기존에 완료된 문의는 완료 날짜가 기록되지 않았으므로 관리자가 검토해 삭제해야 합니다. 백업본에는 삭제된 개인정보가 남을 수 있으므로 백업에서도 보유 기간을 지키는 절차가 필요합니다. 현재 자동 백업·백업 삭제 기능은 없습니다.

요청 제한은 기본적으로 서버에 직접 연결한 상대 IP를 사용합니다. 프록시가 `X-Forwarded-For`에 실제 접속자 IP를 마지막 값으로 설정하거나 추가하고, 그 프록시의 **연결 IP를 확인한 경우에만** `TRUSTED_PROXY_IPS`에 지정하세요. 잘못된 IP를 신뢰하면 요청 제한을 우회할 수 있습니다.

## A. 서울 서버(AWS Lightsail 등) + Docker + Caddy (권장)

국내 보관이라 국외 이전 문제가 없고, 요금이 고정입니다. 서버에 한 번 접속해 명령을 입력해야 합니다.

1. Lightsail에서 **Ubuntu 인스턴스**를 서울 리전으로 만들고 고정 IP를 붙입니다. 방화벽에서 80, 443 포트를 엽니다.
2. 도메인 업체(가비아, 후이즈, Cloudflare 등)에서 도메인의 **A 레코드**를 그 고정 IP로 지정합니다.
3. 서버에 접속해서 아래를 순서대로 실행합니다.

```bash
sudo apt update && sudo apt install -y docker.io caddy git
git clone <저장소 주소> marine && cd marine        # 또는 파일을 직접 올립니다
sudo docker build -t marine .
sudo install -d -m 700 /srv/marine-data
sudo install -m 600 /dev/null /srv/marine.env
sudoedit /srv/marine.env     # ADMIN_PASSWORD=12자-이상의-길고-추측하기-어려운-값 입력
sudo docker run -d --name marine --restart unless-stopped \
  -p 127.0.0.1:8080:8080 \
  -v /srv/marine-data:/data \
  --env-file /srv/marine.env \
  marine
```

   **요청 제한이 방문자별로 적용되게 하려면** 컨테이너가 Caddy의 접속 IP를 신뢰하도록 알려야 합니다. 이 설정이 없으면 모든 방문자가 하나의 IP로 보여서 등록 제한(분당 5회)과 관리자 로그인 제한을 모두가 나눠 쓰고, 누군가 로그인 시도를 반복하면 관리자 로그인이 막힐 수 있습니다.

```bash
# 컨테이너가 보는 Caddy의 접속 IP(Docker 기본 브리지의 게이트웨이)를 확인합니다. 보통 172.17.0.1 입니다.
sudo docker network inspect bridge --format '{{(index .IPAM.Config 0).Gateway}}'
# 나온 값을 /srv/marine.env 에 한 줄로 추가하고 컨테이너를 다시 만듭니다.
#   TRUSTED_PROXY_IPS=172.17.0.1
```

   확인: 서로 다른 두 기기에서 소식 받기를 한 번씩 해 보고, 한 기기에서 6번 연속 실패해도 다른 기기는 영향이 없어야 합니다.

4. Caddy가 HTTPS 인증서를 자동으로 발급하게 `/etc/caddy/Caddyfile`을 이렇게 바꿉니다(`example.com`은 실제 도메인).

```
example.com {
    reverse_proxy 127.0.0.1:8080
}
```

```bash
sudo systemctl reload caddy
```

운영 모드에서는 `ADMIN_PASSWORD`가 없으면 서버가 시작되지 않습니다. 관리자 쿠키에는 항상 `Secure`가 붙고 HSTS 헤더가 전송됩니다. 실제 도메인에서 HTTP 접속이 HTTPS로 전환되는지, 로그인 후 관리자 데이터를 조회할 수 있는지 확인하세요. HSTS 헤더만으로 프록시의 HTTPS 설정을 대신할 수 없습니다.
환경 파일은 셸 명령 기록에 비밀번호를 남기지 않기 위한 방법입니다. Docker 관리 권한이 있는 사용자는 컨테이너 환경변수를 볼 수 있으므로 Docker 접근 권한도 제한하세요.

5. 업데이트할 때는 파일을 갱신하고 이미지를 다시 만들어 컨테이너를 교체합니다. 데이터는 `/srv/marine-data`에 남습니다.

```bash
sudo docker build -t marine . && sudo docker rm -f marine
# 위의 docker run 명령을 다시 실행
```

## B. Render (서버 관리가 싫을 때)

클릭 위주로 배포할 수 있습니다. 단, **서버가 해외(가까운 곳은 싱가포르)** 이므로 위 0번의 국외 이전 안내를 처리방침에 넣어야 합니다.

1. 이 폴더를 GitHub 저장소에 올립니다(`.gitignore`가 `data/`를 제외합니다).
2. Render에서 New > Web Service > 저장소 선택 > 런타임은 **Docker**.
3. **Disk**를 추가하고 Mount Path를 `/data`로 지정합니다. (디스크는 유료 인스턴스에서만 붙일 수 있는 것으로 알고 있으니 Render 요금 안내에서 확인하세요. 디스크가 없으면 재배포 때 데이터가 사라집니다.)
4. Environment에 `ADMIN_PASSWORD`를 넣습니다.
5. Custom Domain에 도메인을 연결하고 도메인 업체에서 안내한 CNAME 레코드를 입력합니다. HTTPS는 자동입니다.

## 배포 직후 점검표

- [ ] `https://도메인/healthz` 가 `ok` 를 보여 준다
- [ ] `http://도메인` 접속이 `https://도메인`으로 전환되고 로그인 후 관리자 데이터가 보인다
- [ ] 대기자 등록을 해 보고 `/admin` 에서 보인다 (확인 후 테스트 항목은 삭제)
- [ ] 문의를 보내 접수번호가 나오고 `/admin` 에서 보인다 (확인 후 삭제)
- [ ] `/admin` 이 비밀번호 없이는 열리지 않는다
- [ ] `/privacy` 의 노란 표시 항목(운영자명, 보호책임자, 위탁 업체, 전화번호)을 모두 채우고 안내 상자를 삭제했다
- [ ] 해외 서버라면 처리방침에 국외 이전 항목을 넣었다
- [ ] 서버를 재시작(재배포)한 뒤에도 데이터가 남아 있다
- [ ] `TRUSTED_PROXY_IPS`를 설정했고, 한 기기의 반복 요청이 다른 기기에 영향을 주지 않는다
- [ ] Lightsail 스냅샷(자동 백업)을 켰고, 스냅샷에도 보유 기간을 지키는 절차가 있다
- [ ] 데이터 백업의 접근 권한, 암호화, 보관 기간, 만료 데이터 삭제, 복구 점검 방법을 정했다

## 알려진 한계

- 데이터가 파일이라 규모가 커지면(수만 건) 데이터베이스로 옮겨야 합니다.
- 관리자 세션과 요청 제한(분당 횟수)은 메모리에 있어 서버를 재시작하면 초기화됩니다.
- 이메일 발송 기능은 없습니다. 답변은 관리자 화면에서 연락처를 복사해 직접 보냅니다.

## 2026-12-02 디자인 개편 배포 파일

새 홈은 `/`, 2급 비교 설명서는 `/license-2`입니다. 배포 시 `license-2.html`, `site.css`, `site.js`, `assets/`를 함께 반영하고 수정한 `serve.js`로 재시작하세요. Dockerfile에 모두 포함했습니다. 기존 `data/`를 덮어쓰지 마세요. 배포 후 `/license-2#safety-validity`, 모바일 메뉴, 체크리스트 저장, 기존 `/guide`와 `/contact`를 확인하세요.
