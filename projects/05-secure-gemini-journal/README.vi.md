# 05 · Nhật ký Gemini cá nhân bảo mật: Custom Instructions trên AI Studio + Firebase + Cloud Run

[English](README.md) · **Tiếng Việt** · [Thử trình mô phỏng Firestore rules](https://sylvandao.github.io/portfolio/cloud-run-ai-agents/?lang=vi#p5)

**Mã nguồn đầy đủ:** [sylvandao/gemini-reflections-journal](https://github.com/sylvandao/gemini-reflections-journal) (ứng dụng Next.js, *BetterHuman*)

Đây là thử thách Cloud Run Build & Deploy. Trước khi sinh dòng code đầu tiên, tôi cấu hình **Google AI Studio** để nó *suy nghĩ như một kỹ sư bảo mật*.
Sau đó tôi dùng nó để xây dựng và phát triển một ứng dụng nhật ký AI có xác thực người dùng.

## Sản phẩm bàn giao

| Giai đoạn | Sản phẩm | Vị trí |
|---|---|---|
| 1 | "Hiến pháp" cho AI Studio: mô hình hoá mối đe doạ, OWASP (Web + LLM), cô lập dữ liệu Firestore, quản lý bí mật, vai trò reviewer, kịch bản kiểm thử, sinh README | [`custom-instructions.md`](custom-instructions.md) |
| 2 | Personal Gemini Journal: đăng nhập Google, hội thoại nhiều lượt với Gemini, Firestore cô lập theo chủ sở hữu, Secret Manager | [repo ứng dụng](https://github.com/sylvandao/gemini-reflections-journal) |
| 3 | Tính năng nâng cao ngoài yêu cầu (bên dưới) | [repo ứng dụng](https://github.com/sylvandao/gemini-reflections-journal) |

## Giai đoạn 3: các tính năng tôi phát triển thêm

- **Nhiều nhà cung cấp AI, người dùng tự mang key (BYOK):** Gemini (khuyến nghị), OpenAI, Anthropic, OpenRouter. Key **chỉ nằm trong bộ nhớ của tab**, không lưu vào cookie, storage, Firestore hay log.
- **Live Voice:** một nút trò chuyện giọng nói hợp nhất, cùng chức năng đọc chính tả riêng.
- **Rules RBAC được gia cố:** người dùng không thể tự cấp `role: admin`; nhật ký kiểm toán chỉ cho phép ghi thêm; mọi đường dẫn khác bị từ chối mặc định.
- **API có xác thực và giới hạn tần suất**, giới hạn kích thước request, thông báo lỗi đã được làm sạch.
- **Google Maps**: tìm địa điểm và geocoding qua proxy phía server, key Maps nằm trong Secret Manager.
- **Thông báo và bản tóm tắt hằng tuần** qua webhook Slack, Discord, Gmail; URL webhook được giữ như bí mật.
- **Trang quản trị** có phân quyền RBAC, cùng **giao diện 4 ngôn ngữ** (EN, VI, ZH, KO).
- **Cấu hình Cloud Run cho production:** container standalone, `cloudbuild.yaml`, health check, tên miền riêng.

## Bảng tóm tắt mối đe doạ

| Vùng đe doạ | Rủi ro | Biện pháp |
|---|---|---|
| Đầu vào | Prompt quá lớn hoặc độc hại | Giới hạn kích thước request và giới hạn tần suất |
| Lập luận | Prompt injection trong nội dung nhật ký | Coi nội dung là dữ liệu; system instruction nằm phía server |
| Thực thi công cụ | Lạm dụng API AI | Xác minh Firebase ID token phía server ở mọi route (chữ ký RS256 theo chứng chỉ công khai của Google, kiểm tra `aud`, `iss`, `exp`); nếu sai trả `401` |
| Bộ nhớ & trạng thái | Đọc chéo dữ liệu người dùng | Rule `request.auth.uid == userId`, từ chối mặc định |
| Liên hệ thống | Lộ API key | Secret Manager; key BYOK chỉ trong bộ nhớ |

> **Lưu ý chi phí:** dịch vụ đang đặt `min-instances 1` nên bị tính phí liên tục. Với portfolio miễn phí, hãy đặt `--min-instances 0` hoặc xoá dịch vụ và dùng bài viết này cùng các demo tĩnh.
