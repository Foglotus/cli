# 命令与业务流程

以下示例对应官方 CLI v0.3.6。执行前把 `<...>` 替换为查询所得的真实 ID；示例日期和时间范围也需改为用户指定值。先查看具体命令的 `--help`，对写入保留 `--dry-run` 检查请求，确认授权后才去掉该参数执行。

## 通讯录

```bash
wps365-cli -o json user me --token-type delegated
wps365-cli -o json user search --keyword "张" --page-size 20 --token-type delegated
```

按姓名、邮箱或手机号精确搜索，核对同名结果与 ID 类型，再用于邀请或发消息。分页跟随 `next_page_token`，通过 `--page-token` 获取下一页；`total` 可能受通讯录可见性影响，不作为分页结束条件。不要递归遍历全企业部门或成员。

## 日历与日程

```bash
wps365-cli -o json calendar event list primary \
  --start "2026-12-04T00:00:00+08:00" --end "2026-12-05T00:00:00+08:00" \
  --page-size 50 --token-type delegated

wps365-cli --dry-run -o json calendar event create primary \
  --name "项目评审" --start "2026-12-04T14:00:00+08:00" \
  --end "2026-12-04T15:00:00+08:00" --token-type delegated
```

日期使用带时区的 RFC3339，按用户所在地解释“明天”等相对时间；不要默认 UTC 或把示例时区套给所有用户。先查目标日历和时间冲突，再创建或修改；涉及重复日程时区分整组与单次实例。创建成功后保留事件 ID，必要时用 `calendar event get --help` 确认回读参数。

## 即时通讯

读取指定会话的最近消息：

```bash
wps365-cli -o json im chat-message list "<chat-id>" \
  --order desc --page-size 20 --token-type app
```

v0.3.6 官方 spec 中此聊天记录接口只支持应用身份；上例仅用于用户明确授权的应用操作。如果用户要求以个人身份读取，应说明当前接口限制并查找支持用户身份的官方接口，不能直接改用应用身份绕过。

消息查询的 `--start` / `--end` 是毫秒时间戳。默认从最近消息向前查，遇到任务的时间边界即停止；不要按升序从长会话最早处开始翻页。群组与会话相关子命令以 `im --help` 的实际输出为准。

以当前用户身份发送消息使用 `/v7/messages/create`，接收者是单个 `user` 或 `chat`：

```bash
wps365-cli --dry-run -o json api post "/v7/messages/create" \
  --token-type delegated \
  --data '{"type":"text","receiver":{"type":"user","receiver_id":"<user-id>"},"content":{"text":{"type":"plain","content":"项目评审资料已更新"}}}'
```

先核对接收者和完整内容。多个接收者按已授权名单逐个发送，并记录逐项结果；失败后只处理尚未成功的目标。v0.3.6 的官方 spec 将 `/v7/messages/batch_create` 限定为应用身份，精装 `im message send` 使用该接口。只有用户明确要求以应用身份批量发送时才使用：

```bash
wps365-cli --dry-run -o json im message send \
  --to "<user-id>" --text "项目评审资料已更新" --token-type app
```

## 邮箱与邮件

```bash
wps365-cli -o json mail mailbox list --page-size 20 --token-type delegated
wps365-cli mail mailbox-folder --help
wps365-cli mail message --help
wps365-cli mail draft --help
```

先列出用户可见邮箱，再根据文件夹和筛选条件读取邮件。按实际子命令查找邮件、创建草稿和发送；创建草稿不代表已经发信。发送前核对收件人、抄送、主题、正文和附件；用户只要求起草时止于草稿。

## 云文档与文件

```bash
wps365-cli -o json drive list --allotee-type user --page-size 50 --token-type delegated
wps365-cli -o json drive file list "<drive-id>" 0 --page-size 50 --token-type delegated
wps365-cli drive doclib --help
wps365-cli drive file --help
```

`0` 是列盘根目录时的父目录 ID。团队文档先通过 `drive doclib` 查询可访问文档库，再使用得到的 drive ID。下载使用用户指定的本地路径，避免覆盖无关文件；分享链接需确认访问范围，不能为了读取文件而扩大权限。

官方 0.3.x 精装命令不保证有 `drive file upload`。不要把文件正文写入、文档附件上传和创建空文件混为一谈；先确认子命令或对应官方 API 的完整上传流程，再执行。

## 智能文档 Airpage

```bash
wps365-cli -o json airpage get "<file-id>" --token-type delegated
wps365-cli airpage block get --help
wps365-cli --dry-run -o json airpage block create "<file-id>" \
  --content "本周项目进展" --token-type delegated
```

`airpage get` 返回基本信息，正文通过块接口读取。`block create --content` 写入一个纯文本段落，默认父块是 `doc`；它不会把 Markdown 转为标题、列表或图片。

复杂正文使用官方 v2 块协议。先获取块结构，再构造对应块操作；v2 请求体直接使用块请求字段，不额外包一层 `request`。不要使用旧 v1 的 `--arg` 或将 `airpage import` 当作任意正文写入工具。导入、导出先查看 `airpage --help` 对文件格式的要求。

## 智能表格 Airsheet

```bash
wps365-cli -o json airsheet worksheet list "<file-id>" --token-type delegated
wps365-cli airsheet data get --help
wps365-cli airsheet data update --help
```

先确认工作表 ID、目标选区和已有值，再写入。`airsheet data update --range-data-body` 接受 JSON 数组；根据官方修正，单元格范围使用 `row_from`、`row_to`、`col_from`、`col_to`，公式操作使用 `op_type: "cell_operation_type_formula"` 和 `formula`。不要照抄旧帮助中仅使用 `row` / `col` 的示例，它可能把内容写到 A1。

从当前接口 schema 确认索引和范围含义，不凭 A1 地址猜数字。预览后写入，再读取目标选区确认落点与值。追加行前确认表头、数据类型以及是否已有同一记录，避免重试产生重复行。

## 多维表 DbSheet

```bash
wps365-cli -o json dbsheet schema get "<file-id>" --token-type delegated
wps365-cli dbsheet record --help
wps365-cli dbsheet record-page --help
```

先取得数据表、字段、视图和字段类型，再按真实字段 ID 构造查询或写入。不要凭显示名称猜记录 schema；人员、关联、附件等字段需要对应的结构化值。大表按当前命令提供的分页字段读取；批量更新保留每条记录的成功 / 失败结果，不把部分成功报告成全部成功。

## 会议、纪要与录制

```bash
wps365-cli -o json meeting list \
  --start "1796313600" --end "1796400000" --page-size 20 --token-type delegated
wps365-cli meeting minute --help
wps365-cli meeting recording --help
```

会议列表的时间是 Unix 秒，查询范围受 60 天限制；消息历史使用毫秒，不要混用。默认列表返回已结束会议，查询进行中会议需按帮助传入 `--join-code`；应用身份查询也要求入会码。

用返回的会议 ID 获取纪要、摘要、转写或录制信息。结束会议、移除参会人和转让主持人会影响其他人，必须属于用户明确授权的任务。

## 通用 API

```bash
wps365-cli --dry-run -o json api get "/v7/users/current" --token-type delegated
```

先查 `api get --help` / `api post --help` 等对应方法。查询参数使用重复的 `--query key=value`，请求体按命令支持的 `--data` 等参数传入。只调用已核对的官方路径，保留业务错误响应与请求标识以便排障；不要用通用 API 绕过权限或扩大用户授权范围。
