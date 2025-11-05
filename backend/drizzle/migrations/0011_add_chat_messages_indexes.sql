-- チャットメッセージのインデックスを追加（パフォーマンス改善）
CREATE INDEX idx_chat_messages_room_id ON chat_messages(room_id);
CREATE INDEX idx_chat_messages_room_created ON chat_messages(room_id, created_at);
