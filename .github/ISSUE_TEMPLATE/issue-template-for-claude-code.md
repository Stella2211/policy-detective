---
name: Issue Template for Claude Code
about: Issue Template for Claude Code
title: ''
labels: ''
assignees: ''

---

## 詳細

## 注意事項
- anyやasなどの型安全性を低下させる可能性のある実装は避けてください
- README.mdやCLAUDE.md、docs/フォルダ内の各ファイルなどのドキュメントを更新するのを忘れないでください
- ドキュメントの更新時は、.claude/commands/update-docs.mdにある規則を遵守して更新してください
- ドキュメントの更新後は、`bun run sync-docs`を実行して同期を行ってください
- バックエンドAPIの呼び出し処理を実装する場合は、Tanstack Queryとclientによる型安全な呼び出しを行ってください
- 実装が完了したら、`bun run check`と`bun run format`でコードのエラーチェックとフォーマットを行ってください

@claude 対応してください。
