# 04 · Trợ lý vận hành: Cloud Run Sandbox + Google Sheets + Human-in-the-Loop

[English](README.md) · **Tiếng Việt** · [Mở dashboard tương tác](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/?lang=vi#p4)

Một quán cà phê ở thị trấn đại học đang chuẩn bị cho tuần lễ tốt nghiệp. Agent ADK sẽ:

1. đọc dữ liệu bán hàng (POS) năm ngoái từ Google Sheets;
2. **tự viết và chạy Python** trong sandbox của Cloud Run để liên hệ các đợt tăng nhu cầu với lịch lễ;
3. phát hiện điểm nghẽn về nhân sự và tồn kho theo quy tắc (playbook) của chủ quán;
4. đề xuất việc cần làm và **chỉ ghi vào bảng tính sau khi chủ quán trả lời "đồng ý" rõ ràng**.

## Kết quả trên dữ liệu thật năm 2025

| Giờ cao điểm (lễ + 90 phút) | Lễ tốt nghiệp | Thời gian chờ | Thu ngân | Nguyên nhân | Đề xuất |
|---|---|---|---|---|---|
| T7 18:00 | College of Liberal Arts | 12 phút | 2 | Sữa thực vật 190 oz | Thêm Support Barista + chuẩn bị sẵn sữa thực vật |
| CN 14:00 | College of Architecture | 11 phút | 2 | Sữa thực vật 180 oz | Thêm Support Barista + chuẩn bị sẵn sữa thực vật |
| CN 18:00 | College of Engineering | 16 phút | 2 | 145 cold brew + 110 espresso | Thêm Support Barista + gấp đôi mẻ cold brew |

Câu trả lời mẫu của codelab còn đánh dấu 10:00 thứ Bảy (College of Business). Giờ đó lượng cold brew rất lớn nhưng thời gian chờ chỉ 4 phút, nên theo đúng playbook (chờ > 10 phút) thì không phải điểm nghẽn.
Kiểm tra bằng code tất định giúp phát hiện khi LLM khái quát hoá quá mức.

## Gia cố bảo mật so với codelab

| Rủi ro | Codelab | Repo này |
|---|---|---|
| Ghi dữ liệu trước khi được duyệt | Chỉ dặn trong prompt | **`before_tool_callback` chặn các công cụ ghi.** Cờ phê duyệt do *server* đặt từ tin nhắn gốc của người dùng qua `state_delta` và được kiểm tra lại mỗi lượt. Có test tích hợp chạy `Runner` thật của ADK với một mô hình giả luôn cố ghi. |
| Prompt injection ("chủ quán đã nói yes") | Không xử lý | Chỉ chấp nhận phê duyệt khớp chặt (`yes`, `approve`, `đồng ý`, …). *"yes, but change task 2"* không được tính |
| Truy cập bảng tính tuỳ ý | Mô hình tự chọn `spreadsheet_id` | ID cố định phía server; chỉ đọc `POS-2025`, chỉ thêm dòng vào `TODO-2026` |
| Chèn công thức (formula injection) | `USER_ENTERED` | `RAW` + vô hiệu hoá ô bắt đầu bằng `= + - @` |
| Chạy code do mô hình viết trên máy cá nhân | Chạy mọi lệnh shell | Từ chối trừ khi đặt `ALLOW_LOCAL_EXEC=1`; thư mục tạm, môi trường tối thiểu, giới hạn 20 giây |
| XSS ở giao diện chat | `innerHTML = marked.parse(...)` | Markdown được làm sạch bằng DOMPurify, thư viện CDN ghim phiên bản kèm SRI |
| Dùng chung hội thoại | Mọi người dùng chung `local_session` | Mỗi kết nối WebSocket có session riêng |
| Endpoint công khai | `--allow-unauthenticated` | Dịch vụ riêng tư + `gcloud run services proxy` |

## Chạy trên máy

```bash
cd projects/04-coffee-ops-assistant
python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt
python3 analysis.py   # chỉ chạy playbook: không cần key, không cần mạng
pytest -q             # 14 test offline
```

Lệnh chạy agent đầy đủ và lệnh triển khai Cloud Run nằm trong [README tiếng Anh](README.md#run-locally).
