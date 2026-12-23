# AI Agent trên Google Cloud: 5 dự án hướng tới production

[English](README.md) · **Tiếng Việt** · **[▶ Trang trình diễn tương tác](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/?lang=vi)**

[![CI](https://github.com/sylvandao/cloud-run-ai-agents/actions/workflows/ci.yml/badge.svg)](https://github.com/sylvandao/cloud-run-ai-agents/actions/workflows/ci.yml)

Tôi xây dựng các dự án này trong quá trình học các codelab về Cloud Run thuộc chương trình **Gen AI Academy (APAC)** của Google.
Mỗi dự án đi xa hơn hướng dẫn gốc theo những cách mà một đội kỹ thuật sẽ kỳ vọng:

- **Bảo mật là ưu tiên.** Công cụ và service account đặc quyền tối thiểu, phê duyệt của con người được thực thi bằng code, chống prompt injection và XSS, không mở endpoint công khai có thể bị tính phí.
- **Kiểm thử tất định.** 33 test offline chạy trên CI **không cần API key**. Các mô hình giả có kịch bản điều khiển `Runner` thật của ADK.
- **Dễ hiểu.** Mỗi dự án có một demo tương tác trên GitHub Pages (lưu trữ miễn phí). Demo chạy trên trình duyệt với dữ liệu thật, và logic trên trình duyệt được đối chiếu với Python ở mỗi lần push.

[![Xem trước](docs/assets/img/cards/showcase.jpg)](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/?lang=vi)

## Các dự án

| # | Dự án | Nội dung | Phần tôi bổ sung ngoài codelab |
|---|---|---|---|
| 01 | [**Kỹ thuật AI agent với ADK**](projects/01-adk-agent-engineering/README.vi.md) | Gọi công cụ (Google Search), đầu ra có cấu trúc bằng Pydantic, pipeline đa agent critic → reviser | Hợp đồng `extra="forbid"` nghiêm ngặt; test với LLM giả chứng minh state truyền giữa các agent |
| 02 | [**Barista AI dùng RAG**](projects/02-rag-barista/README.vi.md) | Agent RAG chạy trên Streamlit + Cloud Run; tuỳ chọn Firestore Vector Search | Chuyển việc lọc chất gây dị ứng **từ prompt sang code**; các kịch bản kiểm thử của codelab thành test tự động |
| 03 | [**Data agent BigQuery MCP**](projects/03-bigquery-mcp-agent/README.vi.md) | Agent ADK dùng BigQuery MCP server của Google để chuyển câu hỏi thành SQL | Chỉ cho phép công cụ đọc, credential tải lười, triển khai riêng tư, SQL tham chiếu, bản đồ trạm từ dữ liệu thật |
| 04 | [**Trợ lý vận hành với sandbox + Sheets**](projects/04-coffee-ops-assistant/README.vi.md) | Agent tự viết và chạy Python trong sandbox Cloud Run, đề xuất việc cần làm, ghi vào Google Sheets | **Cổng human-in-the-loop thực thi bằng code**, chống chèn công thức, giới hạn quyền truy cập bảng tính, giao diện được làm sạch |
| 05 | [**Nhật ký Gemini bảo mật**](projects/05-secure-gemini-journal/README.vi.md) | Custom instructions trên AI Studio → ứng dụng có xác thực với Firebase Auth, Firestore cô lập, Secret Manager | AI nhiều nhà cung cấp (BYOK), Live Voice, RBAC gia cố, 4 ngôn ngữ ([repo ứng dụng](https://github.com/sylvandao/gemini-reflections-journal)) |

<table>
<tr>
<td width="50%"><img src="docs/assets/img/cards/rag.jpg" alt="Demo RAG"><br><sub><b>02</b> · Truy xuất và lọc dị ứng trực tiếp trên trình duyệt</sub></td>
<td width="50%"><img src="docs/assets/img/cards/bigquery-mcp.jpg" alt="Bản đồ trạm"><br><sub><b>03</b> · Kế hoạch gọi công cụ, SQL tham chiếu, 2.521 trạm Citi Bike thật</sub></td>
</tr>
<tr>
<td><img src="docs/assets/img/cards/ops-hitl.jpg" alt="Dashboard POS"><br><sub><b>04</b> · Phân tích POS, kết quả playbook, cổng phê duyệt</sub></td>
<td><img src="docs/assets/img/cards/secure-journal.jpg" alt="Mô phỏng Firestore rules"><br><sub><b>05</b> · Mô phỏng Firestore rules và mô hình mối đe doạ</sub></td>
</tr>
</table>

## Chạy toàn bộ trên máy, miễn phí

```bash
git clone https://github.com/sylvandao/cloud-run-ai-agents && cd cloud-run-ai-agents
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt

make test        # 33 test Python + kiểm tra JS khớp Python, không cần key
make site        # mở trang trình diễn tại http://localhost:8000
```

Để trò chuyện với agent thật, hãy lấy Gemini API key **miễn phí** tại [aistudio.google.com/apikey](https://aistudio.google.com/apikey) rồi làm theo README của từng dự án.
Triển khai lên Cloud Run là tuỳ chọn; mỗi README đều có đầy đủ lệnh `gcloud` và các bước dọn dẹp.

## Ghi nhận

Dựa trên các Google Codelab của Smitha Kolan, Balaji Subramaniam, Aron Eidelman và đội Google Cloud DevRel.
Tôi mở rộng code, viết test, gia cố bảo mật và xây dựng trang trình diễn.
Dữ liệu trạm Citi Bike © Lyft Bikes and Scooters, LLC, sử dụng theo [Citi Bike Data License Agreement](https://citibikenyc.com/data-sharing-policy).

**Tung (Sylvan) Dao** · [sylvandao.github.io](https://sylvandao.github.io/) · [LinkedIn](https://www.linkedin.com/in/sylvandao/)
