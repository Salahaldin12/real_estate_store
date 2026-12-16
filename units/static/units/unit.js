(function () {
    "use strict";

    var U = window.Units;
    var esc = U.esc;
    var num = U.num;
    var ICONS = U.icons;

    var root = document.getElementById("unit");
    var unitId = document.body.getAttribute("data-unit-id");

    function fact(label, value) {
        if (value == null || value === "") return "";
        return '<div><dt>' + esc(label) + '</dt><dd>' + esc(value) + '</dd></div>';
    }

    function rentTypeLabel(unit) {
        if (unit.listing_type !== "rent") return "";
        return unit.rent_type_display || unit.rent_type || "";
    }

    function descriptionBlock(unit) {
        if (!unit.description || !String(unit.description).trim()) return "";
        var formattedDesc = esc(String(unit.description).trim()).replace(/\r?\n/g, "<br>");
        return '<section class="unit-description" aria-label="وصف الوحدة">' +
            '<h2>وصف الوحدة</h2>' +
            '<p>' + formattedDesc + '</p>' +
        '</section>';
    }

    function gallery(unit) {
        var images = unit.images || [];
        var typeName = U.unitTypeLabel(unit);

        if (!images.length) {
            return '<div class="gallery"><div class="gallery-main"><div class="elevation">' +
                U.elevation(unit.floor) + '</div></div></div>';
        }

        var slides = images.map(function (img, i) {
            return '<div class="gallery-slide">' +
                '<img src="' + esc(img.image) + '" alt="' + esc(typeName) + ' - صورة ' + num(i + 1) + '" draggable="false">' +
            '</div>';
        }).join("");

        var controls = '<button type="button" class="gallery-zoom-btn" id="gallery-zoom-btn" aria-label="تكبير الصورة">&#x26F6;</button>';
        var thumbs = "";

        if (images.length > 1) {
            controls +=
                '<button type="button" class="gallery-nav gallery-prev" aria-label="الصورة السابقة">&#10094;</button>' +
                '<button type="button" class="gallery-nav gallery-next" aria-label="الصورة التالية">&#10095;</button>' +
                '<span class="gallery-counter" id="gallery-counter">1 / ' + num(images.length) + '</span>';

            thumbs = '<div class="thumbs">' + images.map(function (img, i) {
                return '<button type="button" class="thumb" data-index="' + i + '" data-src="' + esc(img.image) + '"' +
                    ' aria-label="عرض الصورة ' + num(i + 1) + ' من ' + num(images.length) + '"' +
                    (i === 0 ? ' aria-current="true"' : '') + '>' +
                    '<img src="' + esc(img.image) + '" alt="" draggable="false"></button>';
            }).join("") + '</div>';
        }

        return '<div class="gallery">' +
            '<div class="gallery-main" id="gallery-viewport">' +
                '<div class="gallery-track" id="gallery-track">' + slides + '</div>' +
                controls +
            '</div>' +
            thumbs +
        '</div>';
    }

    /* ---------- نافذة ملء الشاشة (Lightbox) ---------- */
    function createLightbox(images, typeName) {
        var existing = document.getElementById("unit-lightbox");
        if (existing) existing.remove();

        var lb = document.createElement("div");
        lb.id = "unit-lightbox";
        lb.className = "lightbox";
        lb.setAttribute("role", "dialog");
        lb.setAttribute("aria-modal", "true");
        lb.setAttribute("aria-label", "عرض الصور بملء الشاشة");
        lb.hidden = true;

        var navHtml = images.length > 1
            ? '<button type="button" class="lb-nav lb-prev" aria-label="الصورة السابقة">&#10094;</button>' +
              '<button type="button" class="lb-nav lb-next" aria-label="الصورة التالية">&#10095;</button>'
            : "";

        lb.innerHTML =
            '<div class="lb-topbar">' +
                '<span class="lb-counter" id="lb-counter"></span>' +
                '<button type="button" class="lb-close" id="lb-close" aria-label="إغلاق">&times;</button>' +
            '</div>' +
            '<div class="lb-stage" id="lb-stage">' +
                '<img id="lb-img" src="" alt="' + esc(typeName) + '" draggable="false">' +
                navHtml +
            '</div>';

        document.body.appendChild(lb);

        var lbImg = document.getElementById("lb-img");
        var lbCounter = document.getElementById("lb-counter");
        var lbClose = document.getElementById("lb-close");
        var lbStage = document.getElementById("lb-stage");
        var lbPrev = lb.querySelector(".lb-prev");
        var lbNext = lb.querySelector(".lb-next");
        var activeIdx = 0;
        var onSyncCallback = null;

        function show(idx) {
            if (idx < 0) idx = images.length - 1;
            if (idx >= images.length) idx = 0;
            activeIdx = idx;
            lbImg.src = images[activeIdx].image;
            lbCounter.textContent = images.length > 1
                ? num(activeIdx + 1) + " / " + num(images.length)
                : typeName;
            if (typeof onSyncCallback === "function") onSyncCallback(activeIdx);
        }

        function open(idx, onSync) {
            onSyncCallback = onSync;
            show(idx);
            lb.hidden = false;
            document.body.style.overflow = "hidden";
            lbClose.focus();
        }

        function close() {
            lb.hidden = true;
            document.body.style.overflow = "";
        }

        lbClose.addEventListener("click", close);
        if (lbPrev) lbPrev.addEventListener("click", function (e) { e.stopPropagation(); show(activeIdx - 1); });
        if (lbNext) lbNext.addEventListener("click", function (e) { e.stopPropagation(); show(activeIdx + 1); });

        // إغلاق عند الضغط على الخلفية الداكنة خارج الصورة
        lbStage.addEventListener("click", function (e) {
            if (e.target === lbStage) close();
        });

        // دعم السحب بالماوس واللمس داخل ملء الشاشة
        var dragStartX = 0;
        var dragging = false;
        lbStage.addEventListener("pointerdown", function (e) {
            if (e.target.closest(".lb-nav")) return;
            dragging = true;
            dragStartX = e.clientX;
        });
        lbStage.addEventListener("pointerup", function (e) {
            if (!dragging) return;
            dragging = false;
            var diff = e.clientX - dragStartX;
            if (images.length > 1 && Math.abs(diff) > 45) {
                if (diff > 0) show(activeIdx + 1);
                else show(activeIdx - 1);
            }
        });

        // دعم لوحة المفاتيح (Esc + الأسهم)
        document.addEventListener("keydown", function (e) {
            if (lb.hidden) return;
            if (e.key === "Escape") close();
            else if (e.key === "ArrowLeft" && images.length > 1) show(activeIdx + 1);
            else if (e.key === "ArrowRight" && images.length > 1) show(activeIdx - 1);
        });

        return { open: open };
    }

    function setupSlider(images, typeName) {
        var viewport = document.getElementById("gallery-viewport");
        var track = document.getElementById("gallery-track");
        var counterEl = document.getElementById("gallery-counter");
        var zoomBtn = document.getElementById("gallery-zoom-btn");
        var prevBtn = root.querySelector(".gallery-prev");
        var nextBtn = root.querySelector(".gallery-next");
        var thumbBtns = Array.prototype.slice.call(root.querySelectorAll(".thumb"));

        if (!viewport || !track || !images.length) {
            return { getCurrentSrc: function () { return ""; } };
        }

        var lightbox = createLightbox(images, typeName);
        var currentIndex = 0;
        var isDragging = false;
        var wasDragged = false;
        var startX = 0;
        var currentTranslate = 0;
        var prevTranslate = 0;

        function updateUI(animate) {
            track.style.transition = animate ? "transform 0.35s cubic-bezier(0.25, 0.8, 0.25, 1)" : "none";
            prevTranslate = currentIndex * viewport.clientWidth;
            track.style.transform = "translate3d(" + prevTranslate + "px, 0, 0)";

            if (counterEl) {
                counterEl.textContent = num(currentIndex + 1) + " / " + num(images.length);
            }

            thumbBtns.forEach(function (btn, idx) {
                if (idx === currentIndex) {
                    btn.setAttribute("aria-current", "true");
                    btn.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
                } else {
                    btn.removeAttribute("aria-current");
                }
            });
        }

        function goTo(index) {
            if (index < 0) index = images.length - 1;
            if (index >= images.length) index = 0;
            currentIndex = index;
            updateUI(true);
        }

        function openFullscreen() {
            lightbox.open(currentIndex, function (syncedIdx) {
                currentIndex = syncedIdx;
                updateUI(false);
            });
        }

        if (zoomBtn) {
            zoomBtn.addEventListener("click", function (e) {
                e.stopPropagation();
                openFullscreen();
            });
        }

        if (prevBtn) prevBtn.addEventListener("click", function () { goTo(currentIndex - 1); });
        if (nextBtn) nextBtn.addEventListener("click", function () { goTo(currentIndex + 1); });

        thumbBtns.forEach(function (btn) {
            btn.addEventListener("click", function () {
                var idx = Number(btn.getAttribute("data-index"));
                if (!isNaN(idx)) goTo(idx);
            });
        });

        viewport.addEventListener("pointerdown", function (e) {
            if (e.target.closest(".gallery-nav") || e.target.closest(".gallery-zoom-btn")) return;
            isDragging = true;
            wasDragged = false;
            startX = e.clientX;
            track.style.transition = "none";
            viewport.classList.add("is-dragging");
            viewport.setPointerCapture(e.pointerId);
        });

        viewport.addEventListener("pointermove", function (e) {
            if (!isDragging) return;
            var diff = e.clientX - startX;
            if (Math.abs(diff) > 6) wasDragged = true;
            if (images.length > 1) {
                currentTranslate = prevTranslate + diff;
                track.style.transform = "translate3d(" + currentTranslate + "px, 0, 0)";
            }
        });

        function endDrag(e) {
            if (!isDragging) return;
            isDragging = false;
            viewport.classList.remove("is-dragging");
            var movedBy = e.clientX - startX;

            // إذا كانت نقرة ثابتة بدون سحب -> افتح الصورة بملء الشاشة
            if (!wasDragged) {
                openFullscreen();
                return;
            }

            if (images.length <= 1) return;

            var threshold = viewport.clientWidth * 0.15;
            if (movedBy > threshold) {
                goTo(currentIndex + 1);
            } else if (movedBy < -threshold) {
                goTo(currentIndex - 1);
            } else {
                updateUI(true);
            }
        }

        viewport.addEventListener("pointerup", endDrag);
        viewport.addEventListener("pointercancel", endDrag);

        viewport.setAttribute("tabindex", "0");
        viewport.addEventListener("keydown", function (e) {
            if (e.key === "ArrowLeft" && images.length > 1) goTo(currentIndex + 1);
            else if (e.key === "ArrowRight" && images.length > 1) goTo(currentIndex - 1);
            else if (e.key === "Enter") openFullscreen();
        });

        window.addEventListener("resize", function () { updateUI(false); });
        updateUI(false);

        return {
            getCurrentSrc: function () {
                return (images[currentIndex] && images[currentIndex].image) || "";
            }
        };
    }

    function render(unit) {
        var isRent = unit.listing_type === "rent";
        var typeName = U.unitTypeLabel(unit);
        var finishingName = U.unitFinishingLabel(unit);
        var rentTypeName = rentTypeLabel(unit);
        var serial = U.unitSerial(unit);
        var place = [unit.district, unit.city].filter(Boolean).join("، ");
        var images = unit.images || [];

        document.title = typeName + " | وحدات";

        root.innerHTML =
            gallery(unit) +
            '<aside class="info">' +
                '<span class="tag ' + (isRent ? "tag-rent" : "tag-sale") + '">' +
                    esc(unit.listing_type_display || (isRent ? "للإيجار" : "للبيع")) + '</span>' +
                (rentTypeName
                    ? '<span class="tag tag-rent-type">' + esc(rentTypeName) + '</span>'
                    : '') +
                '<h1>' + esc(typeName) + '</h1>' +
                '<p class="place">' + ICONS.pin + '<span>' + esc(place) + '</span></p>' +
                '<p class="price price-lg">' + esc(U.formatPrice(unit)) +
                    (isRent ? '<small>/ شهريًا</small>' : '') + '</p>' +
                '<a class="wa-btn" href="' + esc(U.whatsappLink(unit)) + '" target="_blank" rel="noopener noreferrer">' +
                    ICONS.chat + 'تواصل عبر واتساب</a>' +
                '<button type="button" id="share-unit-wa-btn" class="share-wa-btn">' +
                    'مشاركة الوحدة عبر واتساب</button>' +
                '<p class="hint">ستصلنا رسالتك ومعها رابط هذه الوحدة، فنعرف أي وحدة تسأل عنها.</p>' +
                '<dl class="facts">' +
                    fact("كود الوحدة", unit.code) +
                    fact("رقم الوحدة", "#" + num(serial)) +
                    fact("نوع الوحدة", typeName) +
                    fact("نوع الإيجار", rentTypeName) +
                    fact("عدد الغرف", U.roomsLabel(unit.rooms)) +
                    fact("عدد الحمامات", U.bathsLabel(unit.bathrooms)) +
                    fact("المساحة", num(unit.area) + " م²") +
                    fact("الدور", U.floorLabel(unit.floor)) +
                    fact("التشطيب", finishingName) +
                    fact("المدينة", unit.city) +
                    fact("الحي", unit.district) +
                '</dl>' +
                descriptionBlock(unit) +
            '</aside>';

        var slider = setupSlider(images, typeName);

        var shareBtn = document.getElementById("share-unit-wa-btn");
        if (shareBtn && typeof U.shareUnitToWhatsApp === "function") {
            shareBtn.addEventListener("click", function () {
                var activeSrc = slider.getCurrentSrc() ||
                    (images[0] && images[0].image) ||
                    unit.main_image || "";
                var absImage = activeSrc ? new URL(activeSrc, window.location.origin).href : "";

                var sharePayload = {
                    name: typeName,
                    name_display: typeName,
                    title: typeName,
                    code: unit.code,
                    listing_type_display: unit.listing_type_display || (isRent ? "للإيجار" : "للبيع"),
                    rent_type_display: rentTypeName,
                    finishing_display: finishingName,
                    price: unit.price != null
                        ? U.formatPrice(unit) + (isRent ? " / شهريًا" : "")
                        : "",
                    rooms: unit.rooms,
                    bathrooms: unit.bathrooms,
                    area: unit.area != null ? num(unit.area) + " م²" : "",
                    floor: unit.floor,
                    location: place,
                    image: absImage,
                    image_url: absImage
                };

                U.shareUnitToWhatsApp(sharePayload, window.location.href);
            });
        }
    }

    function message(title, text, retry) {
        root.innerHTML = '<div class="notice"><h1>' + esc(title) + '</h1><p>' + esc(text) + '</p>' +
            (retry ? '<button type="button" class="btn btn-outline" id="retry-btn">إعادة المحاولة</button>' : '') +
            '<a class="btn btn-primary" href="/">العودة إلى كل الوحدات</a></div>';
        if (retry) document.getElementById("retry-btn").addEventListener("click", load);
    }

    function load() {
        root.innerHTML = '<div class="detail-skeleton" aria-hidden="true"><div></div><div></div></div>';

        fetch("/api/units/" + encodeURIComponent(unitId) + "/", { headers: { Accept: "application/json" } })
            .then(function (response) {
                if (response.status === 404) {
                    message("هذه الوحدة غير موجودة", "ربما حُذفت أو تغيّر رابطها.", false);
                    return null;
                }
                if (!response.ok) throw new Error("HTTP " + response.status);
                return response.json();
            })
            .then(function (unit) { if (unit) render(unit); })
            .catch(function () {
                message("تعذّر تحميل الوحدة", "تحقق من الاتصال ثم حاول مرة أخرى.", true);
            });
    }

    load();
})();