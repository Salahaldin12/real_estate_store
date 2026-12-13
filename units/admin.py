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
        if obj.image:
            return format_html(
                '<img src="{}" style="width: 80px; height: 60px; object-fit: cover; border-radius: 6px;" />',
                obj.image.url,
            )
        return "لا توجد صورة"


@admin.register(Unit)
class UnitAdmin(ModelAdmin):  # <-- الوراثة من ModelAdmin الخاص بـ unfold
    list_display = (
        "display_serial_number",
        "code",
        "name",
        "listing_type",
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
    list_filter = ("name", "listing_type", "finishing","is_usd" , "rooms", "bathrooms", "floor", "city")
    search_fields = ("code", "name", "city", "district")
    ordering = ("-created_at",)
    list_per_page = 25

    fieldsets = (
        (
            "البيانات الأساسية",
            {
                "fields": ("code", "name", "is_usd", "listing_type", "price"),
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
    )

    inlines = [UnitImageInline]

    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.annotate(
            serial_number=Window(
                expression=RowNumber(),
                order_by=[F("created_at").asc(), F("id").asc()],
            )
        )

    @admin.display(description="#", ordering="serial_number")
    def display_serial_number(self, obj):
        return obj.serial_number