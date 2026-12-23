# 03 · Data Agent: Gemini + BigQuery MCP Server + Cloud Run

[English](README.md) · **Tiếng Việt** · [Xem bản đồ trạm & luồng agent](https://sylvandao.github.io/cloud-run-ai-agents/?lang=vi#p3)

Câu hỏi kinh doanh: *"Ngân sách đủ cho 3 xe cà phê. Nên đặt xe ở trạm Citi Bike nào?"*

Agent ADK này kết nối với **BigQuery MCP server do Google quản lý** (Model Context Protocol).
Nó tự khám phá bộ dữ liệu công khai `new_york_citibike`, tự viết SQL, chạy thử (dry run) rồi trả lời kèm câu truy vấn đã dùng.

```mermaid
sequenceDiagram
  participant U as Người dùng
  participant A as ADK agent (Gemini)
  participant M as BigQuery MCP server
  participant B as BigQuery
  U->>A: 3 trạm tốt nhất cho xe cà phê?
  A->>M: list_table_ids / get_table_info
  A->>M: execute_sql_readonly (giá trị distinct, dry run)
  A->>M: execute_sql_readonly (truy vấn cuối)
  M->>B: SELECT ... LIMIT 3
  A-->>U: Top 3 trạm + lập luận + SQL
```

## Lựa chọn kỹ thuật

- **Đặc quyền tối thiểu ở tầng công cụ:** `tool_filter` chỉ mở các công cụ đọc. Agent không thể sửa dữ liệu.
- **Không cần credential khi import:** ADC được tải lười ở lần gọi MCP đầu tiên. Project ID được truyền qua instruction provider, nhờ đó test chạy offline được.
- **Chống prompt injection:** nội dung bảng được coi là dữ liệu, không phải chỉ thị.
- **SQL tham chiếu:** [`sql/coffee_truck_stations.sql`](sql/coffee_truck_stations.sql) là truy vấn chuẩn độc lập để đối chiếu câu trả lời của agent. Nó xếp hạng các chuyến xuất phát 07:00–10:00 ngày thường và xử lý phép join giữa station id kiểu `INT64` và `STRING`.
- **Demo tĩnh miễn phí:** script [`snapshot_citibike.py`](scripts/snapshot_citibike.py) lưu ảnh chụp có ghi ngày của dữ liệu trạm GBFS công khai, hiển thị thành bản đồ trên GitHub Pages mà không cần backend.

## Chạy trên máy

**BigQuery sandbox** miễn phí (1 TB truy vấn mỗi tháng, không cần thẻ), còn agent có thể dùng Gemini API key miễn phí.
Các lệnh nằm trong [README tiếng Anh](README.md#run-locally).

> Codelab triển khai với `--allow-unauthenticated`, nghĩa là *bất kỳ ai* cũng có thể chạy truy vấn BigQuery tính phí vào project của bạn.
> Dịch vụ được triển khai ở chế độ riêng tư và truy cập qua `gcloud run services proxy` bằng danh tính IAM của người gọi, cách này miễn phí.
