# ❓ FAQ — Часто задаваемые вопросы

---

<details>
<summary><b>Q1: Не получается запустить установочный скрипт / curl зависает на загрузке</b></summary>

### Установка вручную

**1. Узнайте архитектуру процессора роутера:**

```sh
opkg print-architecture
```

| Архитектура | Бинарник |
| --- | --- |
| `aarch64-3.10` | `xkeen-ui-arm64-v8a` |
| `mipsel-3.4` | `xkeen-ui-mips32le` |
| `mips-3.4` | `xkeen-ui-mips32` |

**2. Скачайте нужный файл из [релизов](https://github.com/zxc-rv/XKeen-UI/releases), переименуйте его в `xkeen-ui` и поместите в `/opt/sbin/xkeen-ui`.**

**3. Создайте init-скрипт и запустите сервис:**

```sh
chmod +x /opt/sbin/xkeen-ui && xkeen-ui create-init && xkeen-ui start
```

**4. Откройте панель в браузере:** `http://<IP_роутера>:1000`.

</details>

---

<details>
<summary><b>Q2: Можно ли добавить HTTPS-подписку? Поддерживается ли передача HWID?</b></summary>

Да.

- На ядре **Xray** используйте **Конфигурация → Утилиты → Подписки Xray** — см. [Подписки Xray](Xray-подписки.md).
- На ядре **Mihomo** откройте **Конфигурация → Утилиты → Добавить прокси**, вставьте HTTPS-ссылку и нажмите **Добавить**. HWID-заголовок формируется автоматически.

Также можно воспользоваться автономным [веб-генератором](https://zxc-rv.github.io/XKeen-UI/Outbound_Generator/).

</details>

---

<details>
<summary><b>Q3: Как настроить автопереключение при падении прокси-узла?</b></summary>

Перейдите в **Конфигурация → Утилиты → Шаблоны конфигураций** и выберите подходящий шаблон.

В шаблонах уже настроены два селектора:

- **Fastest** — автоматический выбор узла с минимальным пингом.
- **Fallback** — автоматическое переключение при таймауте.

После импорта шаблона добавьте свою подписку или подключение.

</details>

---

<details>
<summary><b>Q4: Установил панель, но не вижу вкладок «Селекторы» и «Соединения»</b></summary>

Эти вкладки работают через **Clash API** и доступны **только на ядре Mihomo**.

Если ядро Mihomo уже выбрано, убедитесь, что в `/opt/etc/mihomo/config.yaml` указан один из параметров:

```yaml
external-controller: 0.0.0.0:9090
```

или

```yaml
external-controller-unix: mihomo.sock
```

</details>

---

<details>
<summary><b>Q5: Забыл пароль от панели</b></summary>

Выполните по SSH:

```sh
xkeen-ui reset-password
```

Пароль сбросится, и панель перезапустится. Новый пароль задаётся при следующем открытии в браузере.

> [!WARNING]
> Пока новый пароль не задан, панель остаётся **без защиты**.

</details>

---

<details>
<summary><b>Q6: Как обновить панель до последней стабильной или бета-версии?</b></summary>

Запустите установочный скрипт повторно и выберите пункт **Обновить**:

- **Стабильная:** `curl -sSL https://raw.githubusercontent.com/zxc-rv/XKeen-UI/main/setup.sh | sh`
- **Бета (pre-release):** `curl -sSL https://raw.githubusercontent.com/zxc-rv/XKeen-UI/main/setup.sh | sh -s -- --force-prerelease`

Ваши настройки (`/opt/etc/xkeen/xkeen-ui.json`) и бэкапы сохраняются.

</details>

---

<details>
<summary><b>Q7: Где Mihomo хранит кэш подписки (`proxy-providers`), если не указать `path`?</b></summary>

Если поле `path` в `proxy-providers` не задано, Mihomo автоматически вычисляет **MD5-хеш от `url`** и сохраняет файл **без расширения `.yaml`** по пути:

```text
/opt/etc/mihomo/proxies/<md5(url)>
```

Проверить содержимое можно прямо через SSH (`ls -la /opt/etc/mihomo/proxies/`) или через инспектор провайдеров в панели.

</details>

---

<details>
<summary><b>Q8: Где смотреть логи панели и резервные копии?</b></summary>

| Что | Путь |
| --- | --- |
| Журнал панели | `/opt/var/log/xkeen-ui.log` |
| Настройки панели | `/opt/etc/xkeen/xkeen-ui.json` |
| Init-скрипт и порт | `/opt/etc/init.d/S99xkeen-ui` |
| Бэкапы конфигов | `/opt/backups` |

Для подробного логирования можно временно запустить панель с флагом `-d` / `--debug`.

</details>
