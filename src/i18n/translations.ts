import type { Language, ObjectType, RenovationFormat, RiskSeverity } from '../types/calculator';

export interface Translations {
  brandName: string;
  brandSubtitle: string;
  appTitle: string;
  appLead: string;
  localFirstBadge: string;
  tabs: {
    params: string;
    estimate: string;
    risks: string;
    quote: string;
    settings: string;
  };
  navMobile: {
    params: string;
    estimate: string;
    risks: string;
    quote: string;
    settings: string;
  };
  form: {
    sectionTitle: string;
    objectTypeLabel: string;
    areaLabel: string;
    areaUnit: string;
    areaRangeHint: string;
    heightLabel: string;
    heightUnit: string;
    heightPresetsLabel: string;
    formatLabel: string;
    extrasLabel: string;
    bathroomsLabel: string;
    demolitionLabel: string;
    demolitionHint: string;
    wasteLabel: string;
    wasteHint: string;
    deliveryLabel: string;
    deliveryHint: string;
    quickJumpPrefix: string;
    quickJumpBtn: string;
    hints: {
      toggleAria: string;
      objectType: string;
      height: string;
      format: string;
      extras: string;
    };
  };
  objectTypes: Record<ObjectType, { title: string; subtitle: string }>;
  formats: Record<RenovationFormat, { title: string; subtitle: string }>;
  estimate: {
    title: string;
    rangeLabel: string;
    from: string;
    to: string;
    avgPerSqm: string;
    durationLabel: string;
    workingDays: string;
    effectiveAreaLabel: string;
    heightCoeffLabel: string;
    objectCoeffLabel: string;
    chartTitle: string;
    breakdownTitle: string;
    laborLabel: string;
    materialsLabel: string;
    optionsLabel: string;
    volumesTitle: string;
    floorLabel: string;
    ceilingLabel: string;
    wallsLabel: string;
    wetZoneLabel: string;
    totalVolumeLabel: string;
    nextRisksBtn: string;
    nextQuoteBtn: string;
    hints: {
      effectiveArea: string;
      coefficients: string;
    };
  };
  risks: {
    title: string;
    subtitle: string;
    budgetImpactLabel: string;
    scheduleImpactLabel: string;
    mitigationLabel: string;
    severities: Record<RiskSeverity, string>;
    nextQuoteBtn: string;
  };
  quote: {
    title: string;
    subtitle: string;
    nameLabel: string;
    namePlaceholder: string;
    cityLabel: string;
    cityPlaceholder: string;
    defaultCity: string;
    commentLabel: string;
    commentPlaceholder: string;
    previewLabel: string;
    whatsappBtn: string;
    telegramBtn: string;
    copyBtn: string;
    copiedNotice: string;
    telegramCopiedNotice: string;
    pdfBtn: string;
    pdfGenerating: string;
    pdfSuccess: string;
  };
  settings: {
    title: string;
    subtitle: string;
    localNotice: string;
    ratesTitlePrefix: string;
    inCurrencyPrefix: string;
    laborRatePrefix: string;
    materialsRatePrefix: string;
    multipliersTitle: string;
    currenciesTitle: string;
    usdToKztLabel: string;
    usdToRubLabel: string;
    derivedRubLabel: string;
    extrasTitlePrefix: string;
    bathroomRatePrefix: string;
    demolitionRatePrefix: string;
    wasteFixedPrefix: string;
    wastePerSqmPrefix: string;
    deliveryPctLabel: string;
    contactsTitle: string;
    whatsappLabel: string;
    telegramLabel: string;
    resetBtn: string;
    resetDone: string;
    savedNotice: string;
    rateStatus: {
      auto: string;
      manual: string;
      refreshBtn: string;
      refreshing: string;
      resetAutoBtn: string;
      updatedNotice: string;
      offlineNotice: string;
      sourceApi: string;
      sourceCache: string;
      sourceFallback: string;
      sourceManual: string;
      updatedAtPrefix: string;
      settingsLink: string;
    };
    materialPresets: {
      none: string;
      economy: string;
      standard: string;
      premium: string;
    };
    hints: {
      laborRate: string;
      materialsRate: string;
      multipliers: string;
      currencies: string;
      extras: string;
    };
  };
  disclaimer: string;
  footerCopyright: string;
}

export const TRANSLATIONS: Record<Language, Translations> = {
  ru: {
    brandName: 'Intelligent Business Systems®',
    brandSubtitle: 'Allex Master® • Бизнес-аналитика и расчёты',
    appTitle: 'Калькулятор сметы ремонта и объёмов работ',
    appLead: 'Мгновенный расчёт стоимости, приведённой площади, рисков и готового КП на вашем устройстве.',
    localFirstBadge: 'Расчёт локально в браузере · Без отправки на сервер',
    tabs: {
      params: 'Параметры объекта',
      estimate: '1. Смета и объёмы',
      risks: '2. Риски и скрытые расходы',
      quote: '3. Заявка и экспорт PDF',
      settings: 'Настройки расценок',
    },
    navMobile: {
      params: 'Параметры',
      estimate: 'Смета',
      risks: 'Риски',
      quote: 'Заявка',
      settings: 'Настройки',
    },
    form: {
      sectionTitle: 'Входные параметры объекта',
      objectTypeLabel: 'Тип объекта',
      areaLabel: 'Площадь по полу',
      areaUnit: 'м²',
      areaRangeHint: 'от 15 до 500 м²',
      heightLabel: 'Высота потолков',
      heightUnit: 'м',
      heightPresetsLabel: 'Быстрые пресеты',
      formatLabel: 'Формат ремонта',
      extrasLabel: 'Дополнительные параметры',
      bathroomsLabel: 'Количество санузлов',
      demolitionLabel: 'Потребность в демонтаже',
      demolitionHint: 'Снятие старых покрытий, перегородок и сантехники',
      wasteLabel: 'Вывоз строительного мусора',
      wasteHint: 'Фасовка, погрузка и рейс спецтранспорта',
      deliveryLabel: 'Закуп и доставка черновых материалов',
      deliveryHint: 'Снабжение, логистика, разгрузка и подъём на этаж',
      quickJumpPrefix: 'Предварительно',
      quickJumpBtn: 'Открыть смету',
      hints: {
        toggleAria: 'Показать подсказку',
        objectType:
          'Влияет на коэффициент сложности: для вторичного жилья и частных домов закладываются дополнительные работы по основаниям и коммуникациям.',
        height:
          'При потолках выше 2.7 м увеличивается площадь стен, расход смесей и сложность работ, поэтому применяется повышающий коэффициент.',
        format:
          'Определяет технологический состав этапов и базовую ставку работ и черновых материалов на 1 м².',
        extras:
          'Санузлы добавляют разводку труб, гидроизоляцию и плитку; демонтаж, вывоз мусора и доставка рассчитываются отдельными позициями.',
      },
    },
    objectTypes: {
      new_build: {
        title: 'Новостройка (черновая)',
        subtitle: 'Бетонная коробка без старой отделки',
      },
      secondary: {
        title: 'Вторичное жильё',
        subtitle: 'Старый фонд, возможны скрытые дефекты и демонтаж',
      },
      house: {
        title: 'Частный дом / коттедж',
        subtitle: 'Повышенные требования к инженерии и узлам',
      },
      commercial: {
        title: 'Коммерческое помещение',
        subtitle: 'Офис, салон или ритейл с повышенной нагрузкой',
      },
    },
    formats: {
      cosmetic: {
        title: 'Косметический',
        subtitle: 'Обновление отделки без сложной инженерии и переноса стен',
      },
      capital: {
        title: 'Капитальный',
        subtitle: 'Демонтаж, выравнивание, электрика/сантехника, чистовая отделка',
      },
      designer: {
        title: 'Дизайнерский / Премиум',
        subtitle: 'Сложные узлы, нестандартные материалы, высокая детализация',
      },
    },
    estimate: {
      title: 'Смета и объёмы работ',
      rangeLabel: 'Предварительный бюджет (От — До)',
      from: 'От',
      to: 'До',
      avgPerSqm: 'Средняя ставка за м²',
      durationLabel: 'Оценочный срок работ',
      workingDays: 'раб. дн.',
      effectiveAreaLabel: 'Приведённая площадь',
      heightCoeffLabel: 'Коэф. высоты (к 2.7 м)',
      objectCoeffLabel: 'Коэф. объекта',
      chartTitle: 'Структура распределения бюджета',
      breakdownTitle: 'Детализация по статьям затрат',
      laborLabel: 'Работы мастеров и инженерия',
      materialsLabel: 'Черновые и расходные материалы',
      optionsLabel: 'Доп. опции, санузлы и логистика',
      volumesTitle: 'Ориентировочные объёмы поверхностей',
      floorLabel: 'Площадь пола',
      ceilingLabel: 'Площадь потолков',
      wallsLabel: 'Стены и перегородки (расч.)',
      wetZoneLabel: 'Мокрые зоны / плитка (расч.)',
      totalVolumeLabel: 'Суммарный объём обработки',
      nextRisksBtn: 'Проверить риски и скрытые расходы',
      nextQuoteBtn: 'Перейти к заявке и PDF',
      hints: {
        effectiveArea:
          'При потолках выше 2.7 м увеличивается площадь стен, расход смесей и сложность работ, поэтому применяется повышающий коэффициент.',
        coefficients:
          'Первый множитель учитывает высоту потолков относительно базовых 2.7 м, второй — коэффициент выбранного типа объекта.',
      },
    },
    risks: {
      title: 'Риски и скрытые расходы',
      subtitle: 'Инженерный аудит факторов, способных повлиять на итоговый бюджет и график.',
      budgetImpactLabel: 'Влияние на бюджет',
      scheduleImpactLabel: 'Влияние на сроки',
      mitigationLabel: 'Рекомендация',
      severities: {
        high: 'Высокий риск',
        medium: 'Средний риск',
        low: 'Контрольный запас',
      },
      nextQuoteBtn: 'Сформировать заявку и PDF',
    },
    quote: {
      title: 'Заявка подрядчику и экспорт PDF',
      subtitle: 'Уточните контактные данные и отправьте структурированную смету в мессенджер или сохраните отчёт.',
      nameLabel: 'Ваше имя',
      namePlaceholder: 'Например, Алексей',
      cityLabel: 'Город',
      cityPlaceholder: 'Актау',
      defaultCity: 'Актау',
      commentLabel: 'Комментарий к объекту',
      commentPlaceholder: 'ЖК, этаж, желаемые сроки старта, особенности планировки...',
      previewLabel: 'Текст заявки',
      whatsappBtn: 'Отправить в WhatsApp',
      telegramBtn: 'Открыть Telegram',
      copyBtn: 'Скопировать текст',
      copiedNotice: 'Текст заявки скопирован в буфер обмена',
      telegramCopiedNotice: 'Текст скопирован — вставьте в чат Telegram',
      pdfBtn: 'Скачать смету в PDF',
      pdfGenerating: 'Формируем PDF...',
      pdfSuccess: 'PDF-смета сформирована и скачана',
    },
    settings: {
      title: 'Настройки расценок и контактов',
      subtitle: 'Изменения сохраняются только в localStorage текущего браузера и не передаются третьим лицам.',
      localNotice: 'Локальное хранилище · Данные не покидают устройство',
      ratesTitlePrefix: 'Базовые ставки за м²',
      inCurrencyPrefix: 'в',
      laborRatePrefix: 'Базовая стоимость работ',
      materialsRatePrefix: 'Черновые материалы',
      multipliersTitle: 'Коэффициенты по типу объекта',
      currenciesTitle: 'Курсы валют (база 1 USD)',
      usdToKztLabel: '1 USD в KZT (₸)',
      usdToRubLabel: '1 USD в RUB (₽)',
      derivedRubLabel: 'Кросс-курс 1 RUB',
      extrasTitlePrefix: 'Дополнительные опции и логистика',
      bathroomRatePrefix: 'Доплата за каждый санузел',
      demolitionRatePrefix: 'Демонтаж за м²',
      wasteFixedPrefix: 'Вывоз мусора: базовый рейс',
      wastePerSqmPrefix: 'Вывоз мусора: доплата за м²',
      deliveryPctLabel: 'Закуп и доставка (% от черновых материалов)',
      contactsTitle: 'Контакты для заявок',
      whatsappLabel: 'Номер WhatsApp',
      telegramLabel: 'Ссылка на Telegram',
      resetBtn: 'Сбросить к значениям по умолчанию',
      resetDone: 'Настройки сброшены к значениям по умолчанию',
      savedNotice: 'Сохранено локально',
      rateStatus: {
        auto: 'Автокурс',
        manual: 'Ручной курс',
        refreshBtn: 'Обновить курс',
        refreshing: 'Обновляем...',
        resetAutoBtn: 'Сбросить к автокурсу',
        updatedNotice: 'Актуальные курсы валют обновлены',
        offlineNotice: 'Сеть недоступна — используется кэшированный или резервный курс',
        sourceApi: 'сеть',
        sourceCache: 'кэш 6ч',
        sourceFallback: 'резерв',
        sourceManual: 'ручной ввод',
        updatedAtPrefix: 'обновл.',
        settingsLink: 'Настроить курс',
      },
      materialPresets: {
        none: 'Без материалов',
        economy: 'Эконом',
        standard: 'Стандарт',
        premium: 'Премиум',
      },
      hints: {
        laborRate:
          'Ориентир за 1 м² по полу для капитального ремонта при высоте потолков 2.7 м. Итог автоматически умножается на коэффициенты типа объекта и формата ремонта.',
        materialsRate:
          'Сухие смеси, штукатурка, стяжка, грунтовка, маяки, базовый кабель и трубы на 1 м². Чистовая отделка (плитка, ламинат, обои, сантехника) сюда не входит. Укажите 0, если материалы закупаются отдельно.',
        multipliers:
          'Множитель, корректирующий трудозатраты относительно базовой новостройки (1.00). Например, 1.15 добавляет +15%.',
        currencies:
          'Базовый курс задаётся относительно 1 USD для связки KZT / RUB / USD. Автокурс кэшируется на 6 часов в localStorage; при ручном вводе пересчёт происходит мгновенно.',
        extras:
          'Надбавки за сложные инженерные узлы санузлов, демонтаж, рейсы вывоза мусора и процент на снабжение.',
      },
    },
    disclaimer:
      'Предварительный расчёт носит информационный характер и не является публичной офертой. Точная смета и календарный график фиксируются после технического замера объекта и осмотра инженерных коммуникаций.',
    footerCopyright: 'Intelligent Business Systems® · Allex Master® • Бизнес-аналитика и расчёты',
  },
  en: {
    brandName: 'Intelligent Business Systems®',
    brandSubtitle: 'Allex Master® • Business Analytics & Estimates',
    appTitle: 'Renovation Cost & Work Volume Calculator',
    appLead: 'Instant client-side calculation of budget range, adjusted area, engineering risks, and PDF quote.',
    localFirstBadge: 'Calculated locally in browser · Zero server upload',
    tabs: {
      params: 'Object Parameters',
      estimate: '1. Estimate & Volumes',
      risks: '2. Risks & Hidden Costs',
      quote: '3. Request & PDF Export',
      settings: 'Rates & Contacts',
    },
    navMobile: {
      params: 'Inputs',
      estimate: 'Estimate',
      risks: 'Risks',
      quote: 'Quote',
      settings: 'Settings',
    },
    form: {
      sectionTitle: 'Project Input Parameters',
      objectTypeLabel: 'Property Type',
      areaLabel: 'Floor Area',
      areaUnit: 'm²',
      areaRangeHint: '15 to 500 m²',
      heightLabel: 'Ceiling Height',
      heightUnit: 'm',
      heightPresetsLabel: 'Quick Presets',
      formatLabel: 'Renovation Format',
      extrasLabel: 'Additional Parameters',
      bathroomsLabel: 'Bathrooms Count',
      demolitionLabel: 'Demolition Required',
      demolitionHint: 'Stripping old finishes, partitions, and legacy fixtures',
      wasteLabel: 'Construction Waste Removal',
      wasteHint: 'Bagging, loading, and dedicated haulage trip',
      deliveryLabel: 'Rough Material Procurement & Delivery',
      deliveryHint: 'Sourcing, logistics, unloading, and floor lifting',
      quickJumpPrefix: 'Preliminary',
      quickJumpBtn: 'View Estimate',
      hints: {
        toggleAria: 'Toggle hint',
        objectType:
          'Applies a complexity multiplier: secondary homes and private houses account for extra substrate prep and engineering scope.',
        height:
          'Ceilings higher than 2.7 m increase wall surface area, material consumption, and labor complexity, so an upward multiplier is applied.',
        format:
          'Defines the scope of technological stages and the base labor and rough material rates per m².',
        extras:
          'Bathrooms add plumbing, waterproofing, and tiling; demolition, waste haulage, and delivery are calculated as separate items.',
      },
    },
    objectTypes: {
      new_build: {
        title: 'New Build (Shell & Core)',
        subtitle: 'Bare concrete structure without legacy finishes',
      },
      secondary: {
        title: 'Secondary Housing',
        subtitle: 'Resale unit with potential hidden defects and strip-out',
      },
      house: {
        title: 'Private House / Cottage',
        subtitle: 'Higher engineering scope and multi-zone complexity',
      },
      commercial: {
        title: 'Commercial Space',
        subtitle: 'Office, retail, or studio with heavy-duty requirements',
      },
    },
    formats: {
      cosmetic: {
        title: 'Cosmetic',
        subtitle: 'Finish refresh without major MEP overhaul or wall relocation',
      },
      capital: {
        title: 'Capital / Full',
        subtitle: 'Demolition, surface leveling, electrical/plumbing, full finishing',
      },
      designer: {
        title: 'Designer / Premium',
        subtitle: 'Complex junctions, bespoke materials, precision detailing',
      },
    },
    estimate: {
      title: 'Estimate & Work Volumes',
      rangeLabel: 'Preliminary Budget Range (Min — Max)',
      from: 'From',
      to: 'To',
      avgPerSqm: 'Average rate per m²',
      durationLabel: 'Estimated Duration',
      workingDays: 'work days',
      effectiveAreaLabel: 'Adjusted Area',
      heightCoeffLabel: 'Height factor (vs 2.7 m)',
      objectCoeffLabel: 'Object factor',
      chartTitle: 'Budget Allocation Breakdown',
      breakdownTitle: 'Line-Item Cost Structure',
      laborLabel: 'Craftsmanship & MEP Labor',
      materialsLabel: 'Rough & Consumable Materials',
      optionsLabel: 'Bathrooms, Options & Logistics',
      volumesTitle: 'Estimated Surface Volumes',
      floorLabel: 'Floor Area',
      ceilingLabel: 'Ceiling Area',
      wallsLabel: 'Walls & Partitions (est.)',
      wetZoneLabel: 'Wet Zones / Tiling (est.)',
      totalVolumeLabel: 'Total Surface Processing',
      nextRisksBtn: 'Review Risks & Hidden Costs',
      nextQuoteBtn: 'Proceed to Request & PDF',
      hints: {
        effectiveArea:
          'Ceilings higher than 2.7 m increase wall surface area, material consumption, and labor complexity, so an upward multiplier is applied.',
        coefficients:
          'The first multiplier reflects ceiling height relative to 2.7 m; the second reflects the selected property type factor.',
      },
    },
    risks: {
      title: 'Risks & Hidden Costs',
      subtitle: 'Rule-based engineering review of factors affecting budget variance and delivery schedule.',
      budgetImpactLabel: 'Budget Impact',
      scheduleImpactLabel: 'Schedule Impact',
      mitigationLabel: 'Mitigation',
      severities: {
        high: 'High Risk',
        medium: 'Medium Risk',
        low: 'Standard Reserve',
      },
      nextQuoteBtn: 'Prepare Request & PDF',
    },
    quote: {
      title: 'Contractor Request & PDF Export',
      subtitle: 'Fill in your details to send a structured estimate via WhatsApp, Telegram, or download a clean PDF report.',
      nameLabel: 'Your Name',
      namePlaceholder: 'e.g., Alex',
      cityLabel: 'City',
      cityPlaceholder: 'Aktau',
      defaultCity: 'Aktau',
      commentLabel: 'Project Notes',
      commentPlaceholder: 'Residential complex, floor, target start date, layout notes...',
      previewLabel: 'Request Summary Text',
      whatsappBtn: 'Send via WhatsApp',
      telegramBtn: 'Open Telegram',
      copyBtn: 'Copy Text',
      copiedNotice: 'Request text copied to clipboard',
      telegramCopiedNotice: 'Text copied — paste it into the Telegram chat',
      pdfBtn: 'Download Estimate PDF',
      pdfGenerating: 'Generating PDF...',
      pdfSuccess: 'PDF estimate generated and downloaded',
    },
    settings: {
      title: 'Rates & Contacts Settings',
      subtitle: 'Changes are stored exclusively in this browser localStorage and never transmitted externally.',
      localNotice: 'Local Storage · Data never leaves your device',
      ratesTitlePrefix: 'Base Rates per m²',
      inCurrencyPrefix: 'in',
      laborRatePrefix: 'Base Labor Rate',
      materialsRatePrefix: 'Rough Materials',
      multipliersTitle: 'Property Type Multipliers',
      currenciesTitle: 'Exchange Rates (base 1 USD)',
      usdToKztLabel: '1 USD in KZT (₸)',
      usdToRubLabel: '1 USD in RUB (₽)',
      derivedRubLabel: 'Cross rate 1 RUB',
      extrasTitlePrefix: 'Additional Options & Logistics',
      bathroomRatePrefix: 'Per Bathroom Surcharge',
      demolitionRatePrefix: 'Demolition per m²',
      wasteFixedPrefix: 'Waste Removal Base Trip',
      wastePerSqmPrefix: 'Waste Removal per m²',
      deliveryPctLabel: 'Procurement & Delivery (% of rough materials)',
      contactsTitle: 'Request Contacts',
      whatsappLabel: 'WhatsApp Phone Number',
      telegramLabel: 'Telegram Link',
      resetBtn: 'Reset to Defaults',
      resetDone: 'Settings restored to default values',
      savedNotice: 'Saved locally',
      rateStatus: {
        auto: 'Auto rate',
        manual: 'Manual rate',
        refreshBtn: 'Refresh rates',
        refreshing: 'Refreshing...',
        resetAutoBtn: 'Reset to auto rate',
        updatedNotice: 'Live exchange rates updated',
        offlineNotice: 'Network unavailable — using cached or fallback rate',
        sourceApi: 'live',
        sourceCache: '6h cache',
        sourceFallback: 'fallback',
        sourceManual: 'manual',
        updatedAtPrefix: 'updated',
        settingsLink: 'Rate settings',
      },
      materialPresets: {
        none: 'No materials',
        economy: 'Economy',
        standard: 'Standard',
        premium: 'Premium',
      },
      hints: {
        laborRate:
          'Benchmark per m² of floor area for capital renovation at 2.7 m ceiling height. The total automatically multiplies by property type and renovation format factors.',
        materialsRate:
          'Dry mixes, plaster, screed, primer, screeds/beacons, base cable, and pipes per m². Finishing items (tile, laminate, wallpaper, fixtures) are excluded. Enter 0 if materials are bought separately.',
        multipliers:
          'Multiplier adjusting labor scope relative to a baseline new build (1.00). For example, 1.15 adds +15%.',
        currencies:
          'Rates are anchored to 1 USD for KZT / RUB / USD. Auto rates cache in localStorage for 6 hours; manual edits recalculate immediately.',
        extras:
          'Surcharges for wet-zone MEP (bathrooms), demolition, waste haulage trips, and material logistics percentage.',
      },
    },
    disclaimer:
      'This preliminary calculation is for informational budgeting only and does not constitute a binding offer. Final pricing and schedule are confirmed after an on-site measurement and engineering inspection.',
    footerCopyright: 'Intelligent Business Systems® · Allex Master® • Business Analytics & Estimates',
  },
};
