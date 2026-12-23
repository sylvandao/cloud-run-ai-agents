# 02 · AI Barista dùng RAG: ADK + Streamlit + Cloud Run

[English](README.md) · **Tiếng Việt** · [Thử demo truy xuất](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/?lang=vi#p2)

Đây là một barista AI gợi ý đồ uống và bánh **chỉ từ thực đơn thật**, sử dụng kỹ thuật Retrieval-Augmented Generation (RAG).
Agent không tự bịa: nó gọi công cụ truy xuất và chỉ được trả lời dựa trên dữ liệu nhận về.

```mermaid
flowchart LR
  U[Khách hàng] --> S[Streamlit chat<br/>Cloud Run]
  S --> A[ADK LlmAgent<br/>Gemini]
  A -- gọi công cụ --> F["find_menu_items(query, exclude_allergens)"]
  F --> J[(menu.json)]
  F -. tuỳ chọn .-> V[(Firestore<br/>Vector Search)]
  F -- món an toàn dị ứng --> A
  A --> S
```

## Tôi đã cải tiến gì so với codelab

| Codelab | Repo này | Lý do |
|---|---|---|
| `get_menu()` trả về cả thực đơn, chỉ dặn mô hình trong prompt | `find_menu_items()` **lọc chất gây dị ứng bằng code** trước khi mô hình thấy món ("lactose intolerant" → loại `dairy`) | Mô hình có thể phớt lờ prompt, nhưng không thể vượt qua bộ lọc code |
| Không có test | 9 test offline bao phủ 3 kịch bản kiểm thử thủ công của codelab (mạnh + nóng → Espresso, bẫy món ngoài thực đơn, không dung nạp lactose) | Kiểm thử lặp lại được và chạy trên CI |
| Chuỗi lỗi chứa nguyên exception | Chỉ trả về loại exception | Tránh lộ chi tiết nội bộ |
| `unsafe_allow_html=True` gần chỗ hiển thị output của mô hình | HTML chỉ dùng cho header tĩnh; văn bản của mô hình được escape | Chống XSS từ output của LLM |

Logic chấm điểm được chuyển sang JavaScript cho [demo trên GitHub Pages](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/?lang=vi#p2), nên bạn có thể quan sát việc truy xuất và lọc dị ứng ngay trên trình duyệt.

## Chạy trên máy (miễn phí)

```bash
cd projects/02-rag-barista
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export GOOGLE_GENAI_USE_VERTEXAI=FALSE GOOGLE_API_KEY=<key miễn phí từ aistudio.google.com/apikey>
streamlit run app.py
pytest -q          # không cần key
```

## Triển khai lên Cloud Run (tuỳ chọn, cần bật thanh toán; codelab ước tính dưới 1 USD)

Xem các lệnh `gcloud` trong [README tiếng Anh](README.md#deploy-to-cloud-run-optional-needs-billing-under-1-per-the-codelab).
Tôi dùng service account riêng chỉ có quyền `roles/aiplatform.user` (đặc quyền tối thiểu) thay vì tài khoản mặc định của Compute Engine, vốn có quyền Editor.

**Tuỳ chọn Firestore Vector Search:** tạo database `coffee-menu`, chạy `python3 seed.py`, tạo vector index (dimension 768) rồi triển khai với `MENU_BACKEND=firestore`.
Bộ lọc dị ứng vẫn chạy trên kết quả vector.
