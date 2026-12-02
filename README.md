# ArevChat — защищённый мессенджер

Мессенджер **ArevChat** на Supabase: регистрация, профили, личные чаты, поиск, онлайн-статус, синяя галочка, блокировка, удаление аккаунтов и админ-панель владельца.

## Настройка

1. Выполните `supabase/schema.sql` в SQL Editor Supabase.
2. В `js/config.js` вставьте `SUPABASE_URL` и `SUPABASE_ANON_KEY`.
3. Загрузите файлы на хостинг.
4. Зарегистрируйте первый аккаунт и назначьте владельца:

```sql
update public.profiles set is_owner=true, email='ваш@email' where username='ваш_юзернейм';
```

## Админ-панель

Адрес: `https://ваш-домен/panel-009uotY4oNHdm81zO4jLHn4QELA0xdd6yY2YKYkGY5ibULlATNANYJCxg3rlyi0siJ-QDk6zIJgnHduafYtUD1zb2aygm0smb0MvGM5SkLASC2rGaN_vr4XVH7TFd5WLxLJsZFJbTAt-OmNlijmVt3-0PhwYpiv0-CiVmma1/`

Логин: `owner`  
Пароль: `Gt7#qGVNTvLTi46iIn3Khb!9x`

Пароль используется вместе с email аккаунта Supabase. Не публикуйте секретный адрес и пароль.

## Возможности владельца

- Статистика: пользователи, онлайн, с галочкой, заблокированные.
- Список и поиск всех пользователей.
- Выдача и снятие синей галочки.
- Блокировка с автоматическим выходом пользователя.
- Полное удаление аккаунта; юзернейм освобождается.
- Просмотр переписок и всех сообщений, включая удалённые (🗑).

## Шифрование

Личные сообщения шифруются AES-GCM в браузере; ключ создаётся через ECDH P-256. Владелец читает переписку через отдельный ключ восстановления. При первом входе в админку создайте и сохраните ключ восстановления.

## Структура

- `index.html` — мессенджер ArevChat
- `js/`, `css/` — код и стили
- `panel-009uotY4oNHdm81zO4jLHn4QELA0xdd6yY2YKYkGY5ibULlATNANYJCxg3rlyi0siJ-QDk6zIJgnHduafYtUD1zb2aygm0smb0MvGM5SkLASC2rGaN_vr4XVH7TFd5WLxLJsZFJbTAt-OmNlijmVt3-0PhwYpiv0-CiVmma1/` — админ-панель
- `supabase/schema.sql` — база, RLS и RPC
- `legacy/gahtea-original.html` — исходный вариант интерфейса ArevChat
