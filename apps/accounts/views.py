from rest_framework import generics, mixins, permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken
from drf_spectacular.utils import extend_schema

from apps.accounts.models import ActivityLog, User
from apps.accounts.permissions import IsAdminRole
from apps.accounts.serializers import (
    AdminUserSerializer,
    ApiErrorSerializer,
    EmailTokenObtainPairSerializer,
    LoginRequestSerializer,
    LogoutRequestSerializer,
    RegistrationSerializer,
    TokenPairResponseSerializer,
    UserSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegistrationSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "register"

    def perform_create(self, serializer):
        user = serializer.save()
        ActivityLog.objects.create(user=user, action="registration", description="Student account created")


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "login"

    @extend_schema(
        request=LoginRequestSerializer,
        responses={200: TokenPairResponseSerializer, 401: ApiErrorSerializer},
        tags=["Authentication"],
    )
    def post(self, request):
        serializer = EmailTokenObtainPairSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.user
        if not user.is_active:
            return Response({"detail": "Invalid email or password."}, status=status.HTTP_401_UNAUTHORIZED)
        data = serializer.validated_data
        ActivityLog.objects.create(user=user, action="login", description="User logged in")
        return Response(data)


class LogoutView(APIView):
    @extend_schema(
        request=LogoutRequestSerializer,
        responses={204: None, 400: ApiErrorSerializer},
        tags=["Authentication"],
    )
    def post(self, request):
        refresh_token = request.data.get("refresh")
        if not refresh_token:
            return Response({"refresh": ["This field is required."]}, status=status.HTTP_400_BAD_REQUEST)
        try:
            token = RefreshToken(refresh_token)
        except TokenError:
            return Response({"refresh": ["Invalid or expired refresh token."]}, status=status.HTTP_400_BAD_REQUEST)
        if str(token.get("user_id")) != str(request.user.pk):
            return Response({"refresh": ["Token does not belong to the authenticated user."]}, status=status.HTTP_400_BAD_REQUEST)
        token.blacklist()
        ActivityLog.objects.create(user=request.user, action="logout", description="User logged out")
        return Response(status=status.HTTP_204_NO_CONTENT)


class ProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class AdminUserViewSet(
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.UpdateModelMixin,
    viewsets.GenericViewSet,
):
    queryset = User.objects.all().order_by("email")
    serializer_class = AdminUserSerializer
    permission_classes = [IsAdminRole]
    http_method_names = ["get", "patch", "head", "options"]

    def perform_update(self, serializer):
        user = serializer.save()
        ActivityLog.objects.create(
            user=self.request.user,
            action="user_update",
            description=f"Updated application user {user.pk}",
        )
