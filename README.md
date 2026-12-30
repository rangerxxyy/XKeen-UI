<div align="center">
  <img width="128" height="128" src="frontend/src/assets/favicon.png" alt="XKeen UI">

  <h1>XKeen UI</h1>

  <p>
    Легковесная веб-панель управления сервисом <b>XKeen</b> для роутеров Keenetic / Netcraze
    <br>
    <a href="./wiki/Home.md"><strong>Wiki</strong></a>
    ·
    <a href="./wiki/Guide.md">Руководство</a>
    ·
    <a href="./wiki/Xray-подписки.md">Подписки Xray</a>
    ·
    <a href="./wiki/FAQ.md">FAQ</a>
    ·
    <a href="https://github.com/zxc-rv/XKeen-UI/wiki">GitHub Wiki</a>
  </p>

  ![preview](preview.gif)
</div>

---

## 📚 Документация

| Раздел | Описание |
| --- | --- |
| [Wiki (главная)](./wiki/Home.md) | Обзор, доступ, команды CLI, архитектуры и пути в системе |
| [Руководство](./wiki/Guide.md) | Пошаговая настройка после установки (Xray и Mihomo) |
| [Подписки Xray](./wiki/Xray-подписки.md) | Добавление, фильтрация, автообновление и решение проблем |
| [FAQ](./wiki/FAQ.md) | Частые вопросы: ручная установка, подписки, Clash API, сброс пароля |

---

## ✨ Особенности

- 🚀 Установка одной командой (один самодостаточный бинарник)
- 📉 Низкое потребление CPU и RAM
- ⛔ Никаких зависимостей кроме **XKeen**
- ⚓️ Порт по умолчанию: `1000` (меняется в `/opt/etc/init.d/S99xkeen-ui`)
- 🎛️ Управление сервисом: `/opt/etc/init.d/S99xkeen-ui start|restart|stop|status`

## ⚙️ Функционал

- 📊 Мониторинг и управление сервисом XKeen
- 📝 Редактор JSON/YAML с подсветкой, валидацией, шаблонами и автодополнением (CodeMirror 6)
- 📜 Просмотр логов в реальном времени с фильтрацией и выбором часового пояса
- 🔀 Переключение, установка и обновление ядер **Xray** и **Mihomo**
- 🔗 Генерация outbound из ссылок (также [отдельно в браузере](https://zxc-rv.github.io/XKeen-UI/Outbound_Generator/))
- 🩻 Сканер `.dat` и `.mrs` файлов (geoip / geosite / ruleset)
- ⚔️ Полная поддержка Clash API для Mihomo (селекторы, соединения, правила, провайдеры)
- 👁️ Визуализация роутинга и outbounds Xray с проверкой доступности и быстрым переключением
- 💾 Резервное копирование и восстановление конфигураций

## ⚡️ Быстрый старт (установка / обновление / удаление)

### Стабильная (Latest) версия

```sh
curl -sSL https://raw.githubusercontent.com/zxc-rv/XKeen-UI/main/setup.sh | sh
```

### Бета (Pre-release) версия

```sh
curl -sSL https://raw.githubusercontent.com/zxc-rv/XKeen-UI/main/setup.sh | sh -s -- --force-prerelease
```

Подробнее о ручной установке и командах CLI — в **[Wiki](./wiki/Home.md)** и **[FAQ](./wiki/FAQ.md)**.

## 🌐 Доступ извне

Панель рассчитана на работу в локальной сети. Для удалённого доступа рекомендуется использовать VPN (например, **SSTP** или **WireGuard**).

Также поддерживается работа через **KeenDNS**: создайте в веб-конфигураторе поддомен с протоколом `HTTP` и портом панели (`1000` по умолчанию). Обязательно включите авторизацию и используйте надёжный пароль!

> [!CAUTION]
> Открытие доступа к панели из интернета без должных мер безопасности может привести к взлому роутера или утечке данных. Автор проекта не несёт ответственности за такие последствия.

## 🪙 Понравился проект? Поддержи разработку

- [**Cloudtips**](https://pay.cloudtips.ru/p/24b4c4b6)
- Банковская карта: `2204 3203 4161 6409`

## 🙏 Благодарности

- [**Skrill0/XKeen**](https://github.com/Skrill0/XKeen)
- [**jameszeroX/XKeen**](https://github.com/jameszeroX/XKeen)
- [**Anonym-tsk/nfqws-keenetic**](https://github.com/Anonym-tsk/nfqws-keenetic)
- [**Zephyruso/zashboard**](https://github.com/Zephyruso/zashboard)
