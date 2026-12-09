CARD+ ONLINE — ADAPTIVE LIGHT & DARK MODE IN-GAME UI ASSETS (42 Komponen × 2 Mode)
==================================================================================

Seluruh aset UI in-game dirancang dalam DUA versi penuh (Mode Terang & Mode Gelap)
plus 1 Adaptive SVG Sprite (CSS custom properties) sehingga otomatis cocok di semua
20 tema latar belakang (12 tema terang/pastel & 8 tema gelap).

Sorotan Fitur Baru yang Diminta:
1. Chat & Sosial (chat/ — 8 komponen × 2 mode):
   - btn_chat, btn_chat_unread (ada titik notifikasi!), btn_chat_send, btn_quick_chat,
     btn_emote_picker, chat_panel_frame, chat_bubble_self, chat_bubble_other
2. Keluar & Bubarkan Ruangan (room_exit/ — 8 komponen × 2 mode):
   - btn_leave_room (untuk pemain biasa — ikon pintu keluar oranye-koral)
   - btn_disband_room (khusus Host — ikon ruangan silang merah + lencana mahkota Host)
   - btn_kick_player, btn_share_room, btn_room_code_pill, modal_confirm_frame,
     btn_confirm_danger, btn_confirm_cancel
3. Top HUD & Audio/Setelan (hud_top/ — 10 komponen × 2 mode):
   - hud_topbar_pill, btn_settings, btn_theme_toggle, btn_rules_info,
     btn_sfx_on/off, btn_bgm_on/off, btn_mic_on/off
4. Kontrol Gameplay & Tangan (controls/ — 10 komponen × 2 mode):
   - btn_uno_call, btn_uno_catch (TANGKAP!), btn_draw_card, btn_pass_turn,
     btn_sort_hand, btn_play_card, btn_flip_indicator_light/dark, hand_dock_tray, turn_banner_pill
5. Kursi Lawan & Status (player_status/ — 6 komponen × 2 mode):
   - seat_card_normal, seat_card_active, badge_host_crown, badge_ready_check,
     badge_bot_ai, signal_bars_good

File Siap Pakai:
- light/svg & light/webp          : 42 SVG + 42 WebP Mode Terang
- dark/svg  & dark/webp           : 42 SVG + 42 WebP Mode Gelap
- spritesheets/ui_buttons_*.webp  : 28 tombol HUD dalam 1 spritesheet WebP per mode (zero-lag!)
- adaptive/ui_icons_adaptive.svg  : Inline SVG Sprite memakai CSS variables
- adaptive_ui.css                 : Auto-switch via body[data-theme-mode="light" | "dark"]
- AdaptiveUIManager.js            : Class JS (toggle Light/Dark, Chat Drawer + unread, Leave vs Disband Room)
- preview_adaptive_ingame.html    : Demo interaktif HUD in-game (coba ganti Light/Dark, buka Chat, & ganti Role Host!)
- preview_light_vs_dark.png       : Pratinjau berdampingan Mode Terang vs Mode Gelap
