# Stage 1: Build React SPA
FROM node:22-alpine AS frontend-build
WORKDIR /app/web
COPY src/GoalFinder.Web/package*.json ./
RUN npm ci
COPY src/GoalFinder.Web/ ./
RUN npm run build

# Stage 2: Build & publish .NET 10 Web API
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS backend-build
WORKDIR /app/src
COPY src/GoalFinder.Domain/GoalFinder.Domain.csproj GoalFinder.Domain/
COPY src/GoalFinder.Application/GoalFinder.Application.csproj GoalFinder.Application/
COPY src/GoalFinder.Infrastructure/GoalFinder.Infrastructure.csproj GoalFinder.Infrastructure/
COPY src/GoalFinder.Api/GoalFinder.Api.csproj GoalFinder.Api/
RUN dotnet restore GoalFinder.Api/GoalFinder.Api.csproj

COPY src/ ./
RUN dotnet publish GoalFinder.Api/GoalFinder.Api.csproj -c Release -o /app/publish --no-restore

# Stage 3: Production runtime serving both API and React static files
FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS final
WORKDIR /app
COPY --from=backend-build /app/publish ./
COPY --from=frontend-build /app/web/dist ./wwwroot

ENV ASPNETCORE_HTTP_PORTS=8080
ENV ASPNETCORE_ENVIRONMENT=Production
EXPOSE 8080

ENTRYPOINT ["dotnet", "GoalFinder.Api.dll"]
