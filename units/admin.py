from django.contrib import admin
from django.db.models import F, Window
from django.db.models.functions import RowNumber
from django.utils.html import format_html
from unfold.admin import ModelAdmin, TabularInline  # <-- استيراد من unfold
from .models import Unit, UnitImage


class UnitImageInline(TabularInline):  # <-- الوراثة من TabularInline الخاص بـ unfold
    model = UnitImage
    extra = 3
    fields = ("image", "image_preview", "order")
    readonly_fields = ("image_preview",)

    @admin.display(description="معاينة")
    def image_preview(self, obj):
        existing_img = ""
        if obj and obj.pk and obj.image:
            existing_img = format_html(
                '<a href="{0}" target="_blank" rel="noopener noreferrer">'
                '<img src="{0}" alt="معاينة الصورة" '
                'style="width: 80px; height: 60px; object-fit: cover; border-radius: 6px; '
                'display: block; border: 1px solid #d1d5db;" />'
                '</a>',
                obj.image.url,
            )
        else:
            existing_img = '<span class="unit-no-img-text">لا توجد صورة</span>'

        return format_html(
            '<div class="unit-preview-box">'
            '{0}'
            '<img class="live-upload-preview" alt="معاينة فورية" '
            'style="display:none; width: 80px; height: 60px; object-fit: cover; '
            'border-radius: 6px; border: 1px solid #16a34a;" />'
            '</div>'
            '<script>'
            'if (!window.__unitPreviewBound) {{'
            '  window.__unitPreviewBound = true;'
            '  document.addEventListener("change", function(e) {{'
            '    const input = e.target;'
            '    if (!input || input.type !== "file") return;'
            '    const row = input.closest("tr, .inline-related, [data-inline-formset], fieldset");'
            '    if (!row) return;'
            '    const preview = row.querySelector(".live-upload-preview");'
            '    if (!preview) return;'
            '    const file = input.files && input.files[0];'
            '    if (!file) {{'
            '      preview.style.display = "none";'
            '      preview.removeAttribute("src");'
            '      return;'
            '    }}'
            '    preview.src = URL.createObjectURL(file);'
            '    preview.style.display = "block";'
            '    const oldLink = row.querySelector(".unit-preview-box a");'
            '    if (oldLink) oldLink.style.display = "none";'
            '    const noImgText = row.querySelector(".unit-no-img-text");'
            '    if (noImgText) noImgText.style.display = "none";'
            '  }});'
            '}}'
            '</script>',
            existing_img,
        )


@admin.register(Unit)
class UnitAdmin(ModelAdmin):  # <-- الوراثة من ModelAdmin الخاص بـ unfold
    list_display = (
        "display_serial_number",
        "code",
        "name",
        "listing_type",
        "rent_type",
        "rooms",
        "bathrooms",
        "finishing",
        "floor",
        "area",
        "price",
        "is_usd",
        "city",
        "district",
    )
    list_display_links = ("display_serial_number", "code", "name")
    list_filter = (
        "name",
        "listing_type",
        "rent_type",
        "finishing",
        "is_usd",
        "rooms",
        "bathrooms",
        "floor",
        "city",
    )
    search_fields = ("code", "name", "city", "district", "description")
    ordering = ("-created_at",)
    list_per_page = 25

    fieldsets = (
        (
            "البيانات الأساسية",
            {
                "fields": ("code", "name", "is_usd", "listing_type", "rent_type", "price"),
            },
        ),
        (
            "مواصفات الوحدة",
            {
                "fields": ("rooms", "bathrooms", "area", "floor", "finishing"),
            },
        ),
        (
            "الموقع",
            {
                "fields": ("city", "district"),
            },
        ),
        (
            "وصف الوحدة",
            {
                "fields": ("description",),
            },
        ),
    )

    inlines = [UnitImageInline]

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        resolver_match = getattr(request, "resolver_match", None)
        url_name = getattr(resolver_match, "url_name", "") or ""
        if url_name.endswith("_changelist"):
            return qs.annotate(
                serial_number=Window(
                    expression=RowNumber(),
                    order_by=[F("created_at").asc(), F("id").asc()],
                )
            )
        return qs

    @admin.display(description="#", ordering="serial_number")
    def display_serial_number(self, obj):
        return getattr(obj, "serial_number", obj.pk)

    def render_change_form(self, request, context, add=False, change=False, form_url="", obj=None):
        response = super().render_change_form(request, context, add=add, change=change, form_url=form_url, obj=obj)
        if hasattr(response, "render") and not getattr(response, "is_rendered", True):
            response.render()
        toggle_script = (
            "<script>"
            "(function() {"
            "  function syncRentTypeField() {"
            "    const listingSelect = document.getElementById('id_listing_type');"
            "    const rentSelect = document.getElementById('id_rent_type');"
            "    if (!listingSelect || !rentSelect) return;"
            "    const rentWrapper = rentSelect.closest('.field-rent_type') || rentSelect.closest('div[class*=\"field-\"]') || rentSelect.parentElement.parentElement;"
            "    const isRent = listingSelect.value === 'rent';"
            "    if (rentWrapper) rentWrapper.style.display = isRent ? '' : 'none';"
            "    if (!isRent) rentSelect.value = '';"
            "  }"
            "  document.addEventListener('change', function(e) {"
            "    if (e.target && e.target.id === 'id_listing_type') syncRentTypeField();"
            "  });"
            "  if (document.readyState === 'loading') {"
            "    document.addEventListener('DOMContentLoaded', syncRentTypeField);"
            "  } else {"
            "    syncRentTypeField();"
            "  }"
            "})();"
            "</script>"
        )
        if hasattr(response, "content"):
            response.content = response.content + toggle_script.encode("utf-8")
        return response