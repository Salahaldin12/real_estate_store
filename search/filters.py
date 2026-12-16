import django_filters
from django.db.models import Q

from units.models import Unit


class UnitSearchFilter(django_filters.FilterSet):
    # نوع العرض: sale أو rent
    listing_type = django_filters.CharFilter(field_name="listing_type", lookup_expr="exact")

    # نوع الإيجار: administrative أو commercial أو residential
    rent_type = django_filters.CharFilter(method="filter_rent_type", label="نوع الإيجار")

    # نوع الوحدة والتشطيب
    name = django_filters.CharFilter(field_name="name", lookup_expr="exact")
    finishing = django_filters.CharFilter(field_name="finishing", lookup_expr="exact")

    # كود الوحدة: بحث جزئي غير حساس لحالة الأحرف
    code = django_filters.CharFilter(field_name="code", lookup_expr="icontains")

    # بحث بالمكان: يبحث في المدينة والحي والعنوان معًا
    location = django_filters.CharFilter(method="filter_location", label="المكان")

    # نطاق السعر
    min_price = django_filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = django_filters.NumberFilter(field_name="price", lookup_expr="lte")

    # نطاق المساحة
    min_area = django_filters.NumberFilter(field_name="area", lookup_expr="gte")
    max_area = django_filters.NumberFilter(field_name="area", lookup_expr="lte")

    class Meta:
        model = Unit
        fields = ["listing_type", "rent_type", "name", "finishing", "code"]

    def filter_rent_type(self, queryset, name, value):
        val = (value or "").strip()
        if not val:
            return queryset
        listing = (self.data.get("listing_type") or "").strip()
        if listing == "sale":
            return queryset
        return queryset.filter(listing_type="rent", rent_type=val)

    def filter_location(self, queryset, name, value):
        val = (value or "").strip()
        if not val:
            return queryset
        return queryset.filter(
            Q(city__icontains=val)
            | Q(district__icontains=val)
            | Q(address__icontains=val)
        )