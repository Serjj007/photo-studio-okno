/* ==========================================================================
   Фотостудия «Окно» — логика учебного сайта
   Без библиотек: расчёт стоимости, выбор тарифа из прайса, маска телефона,
   проверка полей и экран с итогом заявки.
   ========================================================================== */

(function () {
  "use strict";

  var RATES = {
    weekday: 2000,
    weekend: 3000,
    makeup: 500
  };

  var TARIFF_LABELS = {
    weekday: "Зал «Светлый» · будни",
    weekend: "Зал «Светлый» · выходные"
  };

  var TARIFF_SHORT = {
    weekday: "Будни",
    weekend: "Выходные"
  };

  var HOUR_FORMS = ["час", "часа", "часов"];
  var WEEKDAYS = [
    "воскресенье",
    "понедельник",
    "вторник",
    "среда",
    "четверг",
    "пятница",
    "суббота"
  ];
  var DEFAULT_HINT = "Выберите дату — подставим тариф буднего или выходного дня.";

  var moneyFormat = new Intl.NumberFormat("ru-RU");
  var dateFormat = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric"
  });

  var form = document.getElementById("booking-form");
  if (!form) {
    return;
  }

  var formBody = document.getElementById("form-body");
  var successPanel = document.getElementById("form-success");
  var successTitle = document.getElementById("success-title");
  var editButton = document.getElementById("edit-request");
  var bookingSection = document.getElementById("booking");
  var formCard = form.closest(".booking-form");

  var tariffInputs = Array.prototype.slice.call(
    form.querySelectorAll('input[name="tariff"]')
  );
  var dateInput = document.getElementById("date");
  var durationSelect = document.getElementById("duration");
  var makeupCheckbox = document.getElementById("makeup");
  var makeupRow = makeupCheckbox.closest(".check-row");
  var nameInput = document.getElementById("name");
  var phoneInput = document.getElementById("phone");
  var hint = document.getElementById("tariff-hint");

  var totalCaption = document.getElementById("total-caption");
  var totalBreakdown = document.getElementById("total-breakdown");
  var totalValue = document.getElementById("total-value");

  var successName = document.getElementById("success-name");
  var successTariff = document.getElementById("success-tariff");
  var successDate = document.getElementById("success-date");
  var successDuration = document.getElementById("success-duration");
  var successMakeup = document.getElementById("success-makeup");
  var successTotal = document.getElementById("success-total");

  var priceRows = Array.prototype.slice.call(
    document.querySelectorAll(".price-row")
  );

  var fields = {
    date: {
      wrap: document.getElementById("field-date"),
      input: dateInput,
      error: document.getElementById("date-error")
    },
    name: {
      wrap: document.getElementById("field-name"),
      input: nameInput,
      error: document.getElementById("name-error")
    },
    phone: {
      wrap: document.getElementById("field-phone"),
      input: phoneInput,
      error: document.getElementById("phone-error")
    }
  };

  var today = startOfDay(new Date());
  var pickedRowTimer = null;

  /* ------------------------------------------------------------------------
     Вспомогательные функции
     ------------------------------------------------------------------------ */

  function startOfDay(date) {
    var copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    copy.setHours(0, 0, 0, 0);
    return copy;
  }

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function toISODate(date) {
    return (
      date.getFullYear() +
      "-" +
      pad(date.getMonth() + 1) +
      "-" +
      pad(date.getDate())
    );
  }

  function parseISODate(value) {
    var match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value || ""));
    if (!match) {
      return null;
    }

    var year = Number(match[1]);
    var month = Number(match[2]);
    var day = Number(match[3]);
    var date = new Date(year, month - 1, day);

    if (
      date.getFullYear() !== year ||
      date.getMonth() !== month - 1 ||
      date.getDate() !== day
    ) {
      return null;
    }

    date.setHours(0, 0, 0, 0);
    return date;
  }

  function isWeekend(date) {
    var day = date.getDay();
    return day === 0 || day === 6;
  }

  function getExpectedTariff(date) {
    return isWeekend(date) ? "weekend" : "weekday";
  }

  function plural(number, forms) {
    var lastTwo = number % 100;
    var lastOne = number % 10;

    if (lastTwo >= 11 && lastTwo <= 14) {
      return forms[2];
    }
    if (lastOne === 1) {
      return forms[0];
    }
    if (lastOne >= 2 && lastOne <= 4) {
      return forms[1];
    }
    return forms[2];
  }

  function formatMoney(amount) {
    return moneyFormat.format(amount) + "\u00A0₽";
  }

  function formatDate(date) {
    return dateFormat.format(date).replace(/\s*г\.$/, "");
  }

  function formatDateWithWeekday(date) {
    return formatDate(date) + ", " + WEEKDAYS[date.getDay()];
  }

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
  }

  function hasFinePointer() {
    return (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    );
  }

  /* ------------------------------------------------------------------------
     Расчёт стоимости
     ------------------------------------------------------------------------ */

  function getTariff() {
    var checked = tariffInputs.find(function (input) {
      return input.checked;
    });
    return checked ? checked.value : "weekday";
  }

  function setTariff(tariff) {
    tariffInputs.forEach(function (input) {
      input.checked = input.value === tariff;
    });
  }

  function calculate() {
    var tariff = getTariff();
    var rate = RATES[tariff];
    var hours = Number(durationSelect.value) || 1;
    var makeup = makeupCheckbox.checked;
    var total = (rate + (makeup ? RATES.makeup : 0)) * hours;

    return {
      tariff: tariff,
      rate: rate,
      hours: hours,
      hourWord: plural(hours, HOUR_FORMS),
      makeup: makeup,
      total: total
    };
  }

  function updateTotal() {
    var order = calculate();

    totalCaption.textContent =
      "Итого за " + order.hours + " " + order.hourWord;
    totalBreakdown.textContent =
      formatMoney(order.rate) +
      "/час" +
      (order.makeup
        ? " + гримёрное место " + formatMoney(RATES.makeup) + "/час"
        : "");
    totalValue.textContent = formatMoney(order.total);
  }

  function syncMakeupRow() {
    makeupRow.classList.toggle("is-checked", makeupCheckbox.checked);
  }

  function updateHint() {
    var date = parseISODate(dateInput.value);
    var tariff = getTariff();

    hint.classList.remove("is-error");
    tariffInputs.forEach(function (input) {
      input.removeAttribute("aria-invalid");
    });

    if (!date) {
      hint.textContent = DEFAULT_HINT;
      hint.classList.remove("is-active");
      return;
    }

    var weekend = isWeekend(date);
    var dayKind = weekend ? "выходной" : "будний";
    var expected = getExpectedTariff(date);
    var matches = tariff === expected;
    var dateLabel =
      formatDate(date) + " — " + WEEKDAYS[date.getDay()] + ", " + dayKind + " день";

    if (matches) {
      hint.textContent =
        dateLabel + ". Тариф «" + TARIFF_SHORT[tariff] + "».";
    } else {
      hint.textContent =
        dateLabel +
        ". Выбран тариф «" +
        TARIFF_SHORT[tariff] +
        "», но для этой даты действует тариф «" +
        TARIFF_SHORT[expected] +
        "».";
    }

    hint.classList.add("is-active");
  }

  function handleDateChange() {
    var date = parseISODate(dateInput.value);

    if (date) {
      setTariff(getExpectedTariff(date));
      clearError("date");
    }

    updateHint();
    updateTotal();
  }

  /* ------------------------------------------------------------------------
     Проверка полей
     ------------------------------------------------------------------------ */

  function validators() {
    return {
      date: function () {
        if (!dateInput.value) {
          return "Выберите дату съёмки.";
        }

        var date = parseISODate(dateInput.value);
        if (!date) {
          return "Укажите корректную дату съёмки.";
        }
        if (date < today) {
          return "Эта дата уже прошла — выберите сегодня или позже.";
        }
        return "";
      },

      name: function () {
        var value = nameInput.value.trim();
        if (!value) {
          return "Напишите, как к вам обращаться.";
        }
        if (value.length < 2) {
          return "Имя должно содержать хотя бы 2 буквы.";
        }
        return "";
      },

      phone: function () {
        var digits = phoneInput.value.replace(/\D/g, "");
        if (!digits) {
          return "Укажите телефон для связи.";
        }
        if (digits.length < 11) {
          return "Укажите телефон полностью: +7 (999) 000-00-00.";
        }
        return "";
      }
    };
  }

  function setError(key, message) {
    var field = fields[key];
    field.wrap.classList.add("is-invalid");
    field.input.setAttribute("aria-invalid", "true");
    field.error.textContent = message;
  }

  function clearError(key) {
    var field = fields[key];
    field.wrap.classList.remove("is-invalid");
    field.input.removeAttribute("aria-invalid");
  }

  function validateField(key) {
    var message = validators()[key]();
    if (message) {
      setError(key, message);
      return false;
    }
    clearError(key);
    return true;
  }

  function validateTariff() {
    var date = parseISODate(dateInput.value);
    if (!date) {
      return "";
    }

    var expected = getExpectedTariff(date);
    if (getTariff() === expected) {
      return "";
    }

    var dayKind = isWeekend(date) ? "выходной" : "будний";
    return (
      "Для этой даты (" +
      dayKind +
      " день) нужен тариф «" +
      TARIFF_SHORT[expected] +
      "»."
    );
  }

  /* ------------------------------------------------------------------------
     Маска телефона
     ------------------------------------------------------------------------ */

  function formatPhone(raw) {
    var digits = String(raw || "").replace(/\D/g, "");

    if (!digits) {
      return "";
    }

    if (digits.charAt(0) === "8") {
      digits = "7" + digits.slice(1);
    }
    if (digits.charAt(0) !== "7") {
      digits = "7" + digits;
    }

    digits = digits.slice(0, 11);

    var result = "+7";
    if (digits.length > 1) {
      result += " (" + digits.slice(1, 4);
    }
    if (digits.length >= 5) {
      result += ") " + digits.slice(4, 7);
    }
    if (digits.length >= 8) {
      result += "-" + digits.slice(7, 9);
    }
    if (digits.length >= 10) {
      result += "-" + digits.slice(9, 11);
    }

    return result;
  }

  /* ------------------------------------------------------------------------
     Экран успеха
     ------------------------------------------------------------------------ */

  function showSuccess() {
    var order = calculate();
    var date = parseISODate(dateInput.value);

    successName.textContent = nameInput.value.trim();
    successTariff.textContent = TARIFF_LABELS[order.tariff];
    successDate.textContent = date ? formatDateWithWeekday(date) : "—";
    successDuration.textContent = order.hours + " " + order.hourWord;
    successMakeup.textContent = order.makeup
      ? "Да, + " + formatMoney(RATES.makeup) + "/час"
      : "Нет";
    successTotal.textContent = formatMoney(order.total);

    formBody.hidden = true;
    successPanel.hidden = false;
    successTitle.focus();
  }

  function showForm() {
    successPanel.hidden = true;
    formBody.hidden = false;
  }

  /* ------------------------------------------------------------------------
     События
     ------------------------------------------------------------------------ */

  // Клик по строке прайса: выбираем тариф и ведём к форме.
  priceRows.forEach(function (row) {
    row.addEventListener("click", function (event) {
      var tariff = row.dataset.tariff;

      if (!successPanel.hidden) {
        showForm();
      }

      if (tariff === "makeup") {
        makeupCheckbox.checked = true;
      } else {
        setTariff(tariff);
      }

      syncMakeupRow();
      updateHint();
      updateTotal();

      priceRows.forEach(function (item) {
        item.classList.remove("is-picked");
      });
      row.classList.add("is-picked");

      window.clearTimeout(pickedRowTimer);
      pickedRowTimer = window.setTimeout(function () {
        row.classList.remove("is-picked");
      }, 1600);

      // На сенсорных экранах не фокусируем поле даты, чтобы не открывать
      // системный календарь раньше времени. С клавиатуры и мышью — фокусируем.
      if ((event.detail === 0 || hasFinePointer()) && successPanel.hidden) {
        dateInput.focus({ preventScroll: true });
      }

      bookingSection.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });

      formCard.classList.remove("is-highlighted");
      // Перезапускаем анимацию подсветки формы.
      void formCard.offsetWidth;
      formCard.classList.add("is-highlighted");
    });
  });

  tariffInputs.forEach(function (input) {
    input.addEventListener("change", function () {
      updateHint();
      updateTotal();
    });
  });

  dateInput.addEventListener("input", handleDateChange);
  dateInput.addEventListener("change", handleDateChange);

  durationSelect.addEventListener("change", updateTotal);

  makeupCheckbox.addEventListener("change", function () {
    syncMakeupRow();
    updateTotal();
  });

  nameInput.addEventListener("input", function () {
    if (
      fields.name.wrap.classList.contains("is-invalid") &&
      nameInput.value.trim().length >= 2
    ) {
      clearError("name");
    }
  });

  phoneInput.addEventListener("input", function () {
    // Если пользователь стирает всё поле, не подставляем код страны.
    if (!phoneInput.value.trim()) {
      phoneInput.value = "";
    } else {
      phoneInput.value = formatPhone(phoneInput.value);
    }

    if (
      fields.phone.wrap.classList.contains("is-invalid") &&
      phoneInput.value.replace(/\D/g, "").length === 11
    ) {
      clearError("phone");
    }
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    var firstInvalid = null;
    var focusTarget = null;
    var tariffMessage = validateTariff();

    if (tariffMessage) {
      hint.textContent = tariffMessage;
      hint.classList.add("is-error", "is-active");
      tariffInputs.forEach(function (input) {
        input.setAttribute("aria-invalid", "true");
      });

      var date = parseISODate(dateInput.value);
      var expected = getExpectedTariff(date);
      focusTarget = tariffInputs.find(function (input) {
        return input.value === expected;
      });
      firstInvalid = "tariff";
    } else {
      hint.classList.remove("is-error");
      tariffInputs.forEach(function (input) {
        input.removeAttribute("aria-invalid");
      });
    }

    var keys = ["date", "name", "phone"];
    keys.forEach(function (key) {
      var valid = validateField(key);
      if (!valid && !firstInvalid) {
        firstInvalid = key;
      }
    });

    if (firstInvalid === "tariff" && focusTarget) {
      focusTarget.focus();
      return;
    }

    if (firstInvalid) {
      fields[firstInvalid].input.focus();
      return;
    }

    showSuccess();
  });

  editButton.addEventListener("click", function (event) {
    showForm();

    if (event.detail === 0 || hasFinePointer()) {
      dateInput.focus();
    } else {
      formCard.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start"
      });
    }
  });

  /* ------------------------------------------------------------------------
     Старт
     ------------------------------------------------------------------------ */

  dateInput.min = toISODate(today);
  syncMakeupRow();

  if (parseISODate(dateInput.value)) {
    handleDateChange();
  } else {
    updateHint();
    updateTotal();
  }
})();
