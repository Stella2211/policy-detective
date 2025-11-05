-- チャットメッセージのインデックスを追加（パフォーマンス改善）
-- 複合インデックス(room_id, created_at)は room_id のみのクエリにも使用可能
CREATE INDEX idx_chat_messages_room_created ON chat_messages(room_id, created_at);
