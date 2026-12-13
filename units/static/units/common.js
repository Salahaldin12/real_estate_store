/* دوال مشتركة بين صفحة البحث وصفحة تفاصيل الوحدة */
(function (global) {
    "use strict";

    // رقم الواتساب بالصيغة الدولية بدون + ولا أصفار
    var WHATSAPP_NUMBER = "201105094278";

    var nf = new Intl.NumberFormat("ar-EG", { maximumFractionDigits: 0 });

    var ORDINALS = ["الأرضي", "الأول", "الثاني", "الثالث", "الرابع", "الخامس",
        "السادس", "السابع", "الثامن", "التاسع", "العاشر"];

    function esc(value) {
        return String(value == null ? "" : value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function num(value) {
        return nf.format(Number(value));
    }

    function unitTypeLabel(unit) {
        if (!unit) return "";
        return unit.name_display || unit.name || "";
    }

    function unitFinishingLabel(unit) {
        if (!unit) return "";
        return unit.finishing_display || unit.finishing || "";
    }

    function unitSerial(unit) {
        if (!unit) return "";
        return unit.serial_number != null ? unit.serial_number : unit.id;
    }

    // 0 -> "الدور الأرضي"، 3 -> "الدور الثالث"، 14 -> "الدور ١٤"
    function floorLabel(floor) {
        var n = Number(floor);
        if (isNaN(n)) return "";
        return "الدور " + (ORDINALS[n] || num(n));
    }

    function roomsLabel(rooms) {
        var n = Number(rooms);
        if (rooms == null || rooms === "" || isNaN(n) || n <= 0) return "";
        if (n === 1) return "غرفة واحدة";
        if (n === 2) return "غرفتان";
        if (n >= 3 && n <= 10) return num(n) + " غرف";
        return num(n) + " غرفة";
    }
    function formatPrice(unit) {
        if (!unit || unit.price == null) return "";
        var formatted = num(unit.price);
        return unit.is_usd ? formatted + " $" : formatted + " جنيه";
    }

    function bathsLabel(baths) {
        var n = Number(baths);
        if (baths == null || baths === "" || isNaN(n) || n <= 0) return "";
        if (n === 1) return "حمام واحد";
        if (n === 2) return "حمامان";
        if (n >= 3 && n <= 10) return num(n) + " حمامات";
        return num(n) + " حمام";
    }

    function unitPath(id) {
        return "/unit/" + id + "/";
    }

    // رابط الواتساب: رسالة جاهزة فيها نوع الوحدة وكودها ورقمها التسلسلي ورابط صفحتها
    function whatsappLink(unit) {
        var pageUrl = window.location.origin + unitPath(unit.id);
        var lines = [
            "مرحبًا، أرغب في الاستفسار عن هذه الوحدة:",
            unitTypeLabel(unit)
        ];
        if (unit.code) {
            lines.push("كود الوحدة: " + unit.code);
        }
        lines.push("رقم الوحدة: #" + unitSerial(unit));
        lines.push("رابط الوحدة: " + pageUrl);
        return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(lines.join("\n"));
    }

    /* رسم واجهة عمارة يُضاء فيها دور الوحدة (يظهر عند عدم وجود صور) */
    function elevation(floor) {
        floor = Number(floor) || 0;
        var stories = Math.min(Math.max(floor + 3, 5), 12);
        var ground = 138;
        var h = Math.min(18, 104 / stories);
        var x = 66, w = 108;
        var top = ground - stories * h;
        var svg = '<svg viewBox="0 0 240 160" role="img" aria-hidden="true" preserveAspectRatio="xMidYMax meet">';

        svg += '<path d="M10 ' + ground + 'H230" stroke="#9fc0da" stroke-width="1.5"/>';

        for (var i = 0; i < stories; i++) {
            var y = ground - (i + 1) * h;
            var lit = i === floor;
            svg += '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" ' +
                (lit
                    ? 'class="lit-floor" fill="#f5a524" stroke="#f5a524"'
                    : 'fill="rgba(255,255,255,0.04)" stroke="#9fc0da" stroke-opacity="0.7"') +
                ' stroke-width="1"/>';

            for (var k = 0; k < 4; k++) {
                var wx = x + 12 + k * 24;
                if (i === 0 && (k === 1 || k === 2)) continue;
                svg += '<rect x="' + wx + '" y="' + (y + h * 0.3) + '" width="12" height="' + (h * 0.4) +
                    '" fill="' + (lit ? "#0d2b45" : "#9fc0da") + '" opacity="' + (lit ? "0.55" : "0.35") + '"/>';
            }
        }

        svg += '<rect x="' + (x + 42) + '" y="' + (ground - h * 0.8) + '" width="24" height="' + (h * 0.8) +
            '" fill="none" stroke="#9fc0da" stroke-width="1.2"/>';
        svg += '<path d="M' + (x - 5) + ' ' + top + 'H' + (x + w + 5) + '" stroke="#9fc0da" stroke-width="2"/>';

        var ly = ground - (floor + 0.5) * h;
        svg += '<path d="M' + (x + w) + ' ' + ly + 'H' + (x + w + 16) + '" stroke="#f5a524" stroke-width="1.4"/>';
        svg += '<circle cx="' + (x + w + 16) + '" cy="' + ly + '" r="2.4" fill="#f5a524"/>';

        return svg + "</svg>";
    }

    function formatUnitShareText(unit, pageUrl) {
        var unitName = unitTypeLabel(unit) || unit.title || "وحدة عقارية";
        var listingLabel = unit.listing_type_display || unit.category_label || "";
        var finishingName = unitFinishingLabel(unit);
        var lines = [
            "🏠 *" + unitName + "*",
            unit.code ? "🔖 كود الوحدة: *" + unit.code + "*" : "",
            listingLabel ? "📌 العرض: " + listingLabel : "",
            unit.price_formatted || unit.price ? "💰 السعر: *" + (unit.price_formatted || unit.price) + "*" : "",
            unit.rooms ? "🛏️ الغرف: " + (roomsLabel(unit.rooms) || unit.rooms) : "",
            unit.bathrooms ? "🚿 الحمامات: " + (bathsLabel(unit.bathrooms) || unit.bathrooms) : "",
            unit.area ? "📐 المساحة: " + unit.area : "",
            unit.floor !== undefined && unit.floor !== null && unit.floor !== "" ? "🏢 " + floorLabel(unit.floor) : "",
            finishingName ? "🎨 التشطيب: " + finishingName : "",
            unit.location || unit.city ? "📍 الموقع: " + (unit.location || unit.city) : "",
            pageUrl ? "🔗 تفاصيل الوحدة: " + pageUrl : ""
        ].filter(Boolean);

        return lines.join("\n");
    }

    async function fetchUnitImageFile(imageUrl, fallbackName) {
        if (!imageUrl) return null;
        try {
            var absUrl = new URL(imageUrl, window.location.origin).href;
            var res = await fetch(absUrl, { credentials: "same-origin" });
            if (!res.ok) return null;
            var blob = await res.blob();
            if (!blob || !blob.size) return null;
            var mime = blob.type || "image/jpeg";
            var ext = (mime.split("/")[1] || "jpg").split(";")[0];
            var cleanName = String(fallbackName || "unit")
                .trim()
                .replace(/[^\w\u0600-\u06FF-]+/g, "-") || "unit";
            return new File([blob], cleanName + "." + ext, { type: mime });
        } catch (_) {
            return null;
        }
    }

    async function shareUnitToWhatsApp(unit, pageUrl) {
        var targetUrl = pageUrl || window.location.href;
        var text = formatUnitShareText(unit, targetUrl);
        var imageUrl = unit.image_url || unit.image || (Array.isArray(unit.images) ? unit.images[0] : "");
        var imageFile = await fetchUnitImageFile(imageUrl, unit.code || unitTypeLabel(unit) || unit.title || "unit");

        if (navigator.share) {
            try {
                if (imageFile && (!navigator.canShare || navigator.canShare({ files: [imageFile] }))) {
                    await navigator.share({
                        title: unitTypeLabel(unit) || unit.title || "تفاصيل الوحدة",
                        text: text,
                        files: [imageFile]
                    });
                    return;
                }
                await navigator.share({
                    title: unitTypeLabel(unit) || unit.title || "تفاصيل الوحدة",
                    text: text,
                    url: targetUrl
                });
                return;
            } catch (err) {
                if (err && err.name === "AbortError") return;
            }
        }

        var waUrl = "https://wa.me/?text=" + encodeURIComponent(text);
        window.open(waUrl, "_blank", "noopener,noreferrer");
    }

    var ICONS = {
        pin: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>',
        area: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
        floor: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 20h18M5 20V8l7-4 7 4v12M9 20v-6h6v6"/></svg>',
        room: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10v9"/><path d="M21 10v9"/><path d="M3 16h18"/><path d="M6 16v-3a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v3"/><path d="M7 11V8a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3"/><path d="M13 11V8a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v3"/></svg>',
        bath: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12h16v3a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4v-3z"/><path d="M6 12V6a2 2 0 0 1 4 0"/><path d="M6 19v2"/><path d="M18 19v2"/></svg>',
        finish: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 20l9-9M13 11l-2-2 6-6 4 4-6 6-2-2z"/></svg>',
        photos: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M21 17l-5-5-9 7"/></svg>',
        chevron: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
        chat: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<path stroke-width="1.8" d="M5 3h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-7l-4.5 4v-4H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/>' +
            '<path stroke-width="3.2" transform="translate(7.4 5.2) scale(0.4)" d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>' +
            '</svg>'
    };

    global.Units = {
        esc: esc,
        num: num,
        formatPrice: formatPrice,
        unitTypeLabel: unitTypeLabel,
        unitFinishingLabel: unitFinishingLabel,
        unitSerial: unitSerial,
        floorLabel: floorLabel,
        roomsLabel: roomsLabel,
        bathsLabel: bathsLabel,
        unitPath: unitPath,
        shareUnitToWhatsApp: shareUnitToWhatsApp,
        whatsappLink: whatsappLink,
        elevation: elevation,
        icons: ICONS
    };
})(window);