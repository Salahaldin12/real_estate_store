from django.db.models import F, Window
from django.db.models.functions import RowNumber
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework.filters import OrderingFilter
from rest_framework.generics import ListAPIView

from units.models import Unit
from units.serializers import UnitSerializer

from .filters import UnitSearchFilter


class UnitSearchView(ListAPIView):
    serializer_class = UnitSerializer

    # الفلترة (النوع، نوع الإيجار، الكود، المكان، السعر، المساحة) + الترتيب
    filter_backends = [DjangoFilterBackend, OrderingFilter]
    filterset_class = UnitSearchFilter

    # الترتيب: ?ordering=price أو ?ordering=-price أو ?ordering=rooms أو ?ordering=serial_number
    ordering_fields = ["price", "area", "rooms", "created_at", "serial_number"]
    ordering = ["-created_at"]

    def get_queryset(self):
        return (
            Unit.objects.prefetch_related("images")
            .annotate(
                serial_number=Window(
                    expression=RowNumber(),
                    order_by=[F("created_at").asc(), F("id").asc()],
                )
            )
        )