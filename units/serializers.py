from rest_framework import serializers
from .models import Unit, UnitImage


class UnitImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = UnitImage
        fields = ("id", "image", "order")


class UnitSerializer(serializers.ModelSerializer):
    name_display = serializers.CharField(source="get_name_display", read_only=True)
    listing_type_display = serializers.CharField(source="get_listing_type_display", read_only=True)
    rent_type_display = serializers.CharField(source="get_rent_type_display", read_only=True)
    finishing_display = serializers.CharField(source="get_finishing_display", read_only=True)

    images = UnitImageSerializer(many=True, read_only=True)
    main_image = serializers.SerializerMethodField()

    class Meta:
        model = Unit
        fields = (
            "id",
            "code",
            "name",
            "name_display",
            "listing_type",
            "listing_type_display",
            "rent_type",
            "rent_type_display",
            "finishing",
            "finishing_display",
            "floor",
            "rooms",
            "bathrooms",
            "area",
            "price",
            "is_usd",
            "city",
            "district",
            "main_image",
            "images",
            "created_at",
        )
        read_only_fields = ("id", "created_at")

    def get_main_image(self, obj):
        first = next(iter(obj.images.all()), None)
        if first is None:
            return None
        url = first.image.url
        request = self.context.get("request")
        return request.build_absolute_uri(url) if request else url


class UnitDetailSerializer(UnitSerializer):
    class Meta(UnitSerializer.Meta):
        fields = UnitSerializer.Meta.fields + ("description",)