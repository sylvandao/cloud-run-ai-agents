# 01 · Kỹ thuật xây dựng AI Agent với Google ADK

[English](README.md) · **Tiếng Việt** · [Xem trực quan](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/?lang=vi#p1)

Bối cảnh lab: tôi là kỹ sư agent tại *Cymbal Travel* và cần sửa ba agent mẫu đang lỗi.
Mỗi bản sửa minh hoạ một kỹ thuật cốt lõi của Agent Development Kit (ADK).

| Agent | Vấn đề | Cách sửa | Kỹ thuật ADK |
|---|---|---|---|
| `travel_scout` | Trả lời từ kiến thức cũ của mô hình | Gắn công cụ có sẵn `google_search` | Gọi công cụ / grounding |
| `geo_validator` | Trả về câu văn tự do, làm hỏng hệ thống đặt chỗ | Pydantic `output_schema` (`extra="forbid"`), cấm chuyển agent | Đầu ra có cấu trúc |
| `brochure_auditor` | Pipeline dừng sau bước phản biện | Đăng ký `reviser_agent`, truyền kết quả phản biện qua session state (`output_key` → `{critique}`) | Đa agent `SequentialAgent` |

```mermaid
flowchart LR
  U[Nội dung brochure] --> C[critic_agent<br/>google_search]
  C -- "state['critique']" --> R[reviser_agent]
  R --> O[Bản đã sửa + danh sách thay đổi]
```

## Chạy trên máy (miễn phí)

```bash
cd projects/01-adk-agent-engineering
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
cp .env.example travel_scout/.env   # điền Gemini API key miễn phí tại aistudio.google.com/apikey
cp .env.example geo_validator/.env
cp .env.example brochure_auditor/.env

adk web                              # giao diện dev: chọn agent ở menu
adk run travel_scout                 # hoặc trò chuyện trong terminal
python3 geo_validator/agent.py Japan # -> {"capital":"Tokyo"}
```

Thử với `brochure_auditor`: *"Double check this: You can take a direct train from Hawaii to Japan."*

## Kiểm thử (không cần API key)

```bash
pip install pytest pytest-asyncio && pytest -q
```

Bộ test thay mô hình thật bằng một `BaseLlm` giả có kịch bản sẵn và kiểm tra ba điều:

- schema đầu ra từ chối câu văn và khoá thừa;
- các agent được kết nối đúng như lab yêu cầu;
- kết quả của critic thực sự đi vào instruction của reviser qua session state.

## Ghi chú

- Lab dùng thông tin đăng nhập Agent Platform của Qwiklabs (`GOOGLE_GENAI_USE_ENTERPRISE=true`). Khi chạy trên máy, một API key AI Studio ở gói miễn phí là đủ.
- Ở ADK 2.17, `SequentialAgent` đã bị đánh dấu lỗi thời và được thay bằng `Workflow`. Tôi vẫn giữ `SequentialAgent` để bám sát lab.
