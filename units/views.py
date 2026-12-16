from django.db.models import F, Window
from django.db.models.functions import RowNumber
from rest_framework import viewsets

from .models import Unit
from .serializers import UnitDetailSerializer, UnitSerializer


class UnitViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = UnitSerializer

    filterset_fields = [
        "name",
        "listing_type",
        "rent_type",
        "finishing",
        "floor",
        "rooms",
        "bathrooms",
        "city",
        "district",
    ]
    search_fields = ["code", "name", "city", "district", "description"]
    ordering_fields = ["price", "area", "rooms", "created_at", "serial_number"]

    def get_serializer_class(self):
        if self.action == "retrieve":
            return UnitDetailSerializer
        return UnitSerializer

    def get_queryset(self):
        return (
            Unit.objects.prefetch_related("images")
            .annotate(
                serial_number=Window(
                    expression=RowNumber(),
                    order_by=[F("created_at").asc(), F("id").asc()],
                )
            )
            .order_by("-created_at")  # عرض الأحدث أولاً في الموقع مع احتفاظ كل وحدة برقمها التسلسلي
        )