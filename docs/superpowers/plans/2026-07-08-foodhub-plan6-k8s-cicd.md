# FoodHub Plan 6: Kubernetes Manifests + CI/CD

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add Kubernetes manifests (for portfolio showcase, not live deployment) and GitHub Actions CI/CD pipelines for each service.

**Architecture:** K8s manifests demonstrate production-readiness knowledge. CI/CD pipelines run tests, build Docker images, and push to GHCR on each push to relevant service directories.

**Tech Stack:** Kubernetes, GitHub Actions, Docker, GHCR

## Global Constraints

- K8s manifests are documentation only — not deployed live
- CI/CD triggers per-service (path-based filtering)
- GitHub Container Registry (GHCR) for image storage
- Each service has its own workflow file

---

### Task 1: Kubernetes Manifests

**Files:**
- Create: `k8s/namespace.yml`
- Create: `k8s/configmaps/app-config.yml`
- Create: `k8s/deployments/user-service.yml`
- Create: `k8s/deployments/restaurant-service.yml`
- Create: `k8s/deployments/order-service.yml`
- Create: `k8s/deployments/notification-service.yml`
- Create: `k8s/deployments/api-gateway.yml`
- Create: `k8s/deployments/frontend.yml`
- Create: `k8s/services/user-service.yml`
- Create: `k8s/services/restaurant-service.yml`
- Create: `k8s/services/order-service.yml`
- Create: `k8s/services/notification-service.yml`
- Create: `k8s/services/api-gateway.yml`
- Create: `k8s/services/frontend.yml`
- Create: `k8s/ingress.yml`

**Interfaces:**
- Consumes: Docker images built from each service's Dockerfile
- Produces: Complete K8s manifests demonstrating Deployment, Service, ConfigMap, Ingress patterns

- [ ] **Step 1: Create namespace**

`k8s/namespace.yml`:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: foodhub
```

- [ ] **Step 2: Create ConfigMap**

`k8s/configmaps/app-config.yml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: foodhub-config
  namespace: foodhub
data:
  DB_HOST: "postgresql"
  DB_PORT: "5432"
  DB_USER: "foodhub"
  REDIS_HOST: "redis"
  REDIS_PORT: "6379"
  KAFKA_BOOTSTRAP_SERVERS: "kafka:9092"
  MONGODB_URL: "mongodb://mongodb:27017"
```

- [ ] **Step 3: Create Deployments**

`k8s/deployments/user-service.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: user-service
  namespace: foodhub
  labels:
    app: user-service
spec:
  replicas: 2
  selector:
    matchLabels:
      app: user-service
  template:
    metadata:
      labels:
        app: user-service
    spec:
      containers:
        - name: user-service
          image: ghcr.io/OWNER/foodhub-user-service:latest
          ports:
            - containerPort: 8081
          envFrom:
            - configMapRef:
                name: foodhub-config
          env:
            - name: DB_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: foodhub-secrets
                  key: db-password
            - name: JWT_SECRET
              valueFrom:
                secretKeyRef:
                  name: foodhub-secrets
                  key: jwt-secret
          readinessProbe:
            httpGet:
              path: /actuator/health
              port: 8081
            initialDelaySeconds: 30
            periodSeconds: 10
          livenessProbe:
            httpGet:
              path: /actuator/health
              port: 8081
            initialDelaySeconds: 60
            periodSeconds: 15
          resources:
            requests:
              memory: "256Mi"
              cpu: "200m"
            limits:
              memory: "512Mi"
              cpu: "500m"
```

`k8s/deployments/restaurant-service.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: restaurant-service
  namespace: foodhub
  labels:
    app: restaurant-service
spec:
  replicas: 2
  selector:
    matchLabels:
      app: restaurant-service
  template:
    metadata:
      labels:
        app: restaurant-service
    spec:
      containers:
        - name: restaurant-service
          image: ghcr.io/OWNER/foodhub-restaurant-service:latest
          ports:
            - containerPort: 8082
          env:
            - name: RESTAURANT_MONGODB_URL
              value: "mongodb://foodhub:$(DB_PASSWORD)@mongodb:27017"
            - name: RESTAURANT_KAFKA_BOOTSTRAP_SERVERS
              value: "kafka:9092"
            - name: RESTAURANT_JWT_SECRET
              valueFrom:
                secretKeyRef:
                  name: foodhub-secrets
                  key: jwt-secret
          readinessProbe:
            httpGet:
              path: /health
              port: 8082
            initialDelaySeconds: 10
            periodSeconds: 10
          resources:
            requests:
              memory: "128Mi"
              cpu: "100m"
            limits:
              memory: "256Mi"
              cpu: "300m"
```

`k8s/deployments/order-service.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: order-service
  namespace: foodhub
  labels:
    app: order-service
spec:
  replicas: 2
  selector:
    matchLabels:
      app: order-service
  template:
    metadata:
      labels:
        app: order-service
    spec:
      containers:
        - name: order-service
          image: ghcr.io/OWNER/foodhub-order-service:latest
          ports:
            - containerPort: 8083
          envFrom:
            - configMapRef:
                name: foodhub-config
          env:
            - name: DB_PASSWORD
              valueFrom:
                secretKeyRef:
                  name: foodhub-secrets
                  key: db-password
          readinessProbe:
            httpGet:
              path: /actuator/health
              port: 8083
            initialDelaySeconds: 30
            periodSeconds: 10
          resources:
            requests:
              memory: "256Mi"
              cpu: "200m"
            limits:
              memory: "512Mi"
              cpu: "500m"
```

`k8s/deployments/notification-service.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: notification-service
  namespace: foodhub
  labels:
    app: notification-service
spec:
  replicas: 1
  selector:
    matchLabels:
      app: notification-service
  template:
    metadata:
      labels:
        app: notification-service
    spec:
      containers:
        - name: notification-service
          image: ghcr.io/OWNER/foodhub-notification-service:latest
          ports:
            - containerPort: 8084
          env:
            - name: NOTIFICATION_KAFKA_BOOTSTRAP_SERVERS
              value: "kafka:9092"
            - name: NOTIFICATION_REDIS_URL
              value: "redis://redis:6379"
          readinessProbe:
            httpGet:
              path: /health
              port: 8084
            initialDelaySeconds: 10
            periodSeconds: 10
          resources:
            requests:
              memory: "128Mi"
              cpu: "100m"
            limits:
              memory: "256Mi"
              cpu: "200m"
```

`k8s/deployments/api-gateway.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api-gateway
  namespace: foodhub
  labels:
    app: api-gateway
spec:
  replicas: 2
  selector:
    matchLabels:
      app: api-gateway
  template:
    metadata:
      labels:
        app: api-gateway
    spec:
      containers:
        - name: api-gateway
          image: ghcr.io/OWNER/foodhub-api-gateway:latest
          ports:
            - containerPort: 8080
          env:
            - name: USER_SERVICE_HOST
              value: "user-service"
            - name: RESTAURANT_SERVICE_HOST
              value: "restaurant-service"
            - name: ORDER_SERVICE_HOST
              value: "order-service"
            - name: NOTIFICATION_SERVICE_HOST
              value: "notification-service"
            - name: JWT_SECRET
              valueFrom:
                secretKeyRef:
                  name: foodhub-secrets
                  key: jwt-secret
          readinessProbe:
            httpGet:
              path: /actuator/health
              port: 8080
            initialDelaySeconds: 20
            periodSeconds: 10
          resources:
            requests:
              memory: "256Mi"
              cpu: "200m"
            limits:
              memory: "512Mi"
              cpu: "500m"
```

`k8s/deployments/frontend.yml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: foodhub
  labels:
    app: frontend
spec:
  replicas: 2
  selector:
    matchLabels:
      app: frontend
  template:
    metadata:
      labels:
        app: frontend
    spec:
      containers:
        - name: frontend
          image: ghcr.io/OWNER/foodhub-frontend:latest
          ports:
            - containerPort: 80
          resources:
            requests:
              memory: "64Mi"
              cpu: "50m"
            limits:
              memory: "128Mi"
              cpu: "100m"
```

- [ ] **Step 4: Create Services**

`k8s/services/user-service.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: user-service
  namespace: foodhub
spec:
  selector:
    app: user-service
  ports:
    - port: 8081
      targetPort: 8081
  type: ClusterIP
```

`k8s/services/restaurant-service.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: restaurant-service
  namespace: foodhub
spec:
  selector:
    app: restaurant-service
  ports:
    - port: 8082
      targetPort: 8082
  type: ClusterIP
```

`k8s/services/order-service.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: order-service
  namespace: foodhub
spec:
  selector:
    app: order-service
  ports:
    - port: 8083
      targetPort: 8083
  type: ClusterIP
```

`k8s/services/notification-service.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: notification-service
  namespace: foodhub
spec:
  selector:
    app: notification-service
  ports:
    - port: 8084
      targetPort: 8084
  type: ClusterIP
```

`k8s/services/api-gateway.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: api-gateway
  namespace: foodhub
spec:
  selector:
    app: api-gateway
  ports:
    - port: 8080
      targetPort: 8080
  type: ClusterIP
```

`k8s/services/frontend.yml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: frontend
  namespace: foodhub
spec:
  selector:
    app: frontend
  ports:
    - port: 80
      targetPort: 80
  type: ClusterIP
```

- [ ] **Step 5: Create Ingress**

`k8s/ingress.yml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: foodhub-ingress
  namespace: foodhub
  annotations:
    nginx.ingress.kubernetes.io/rewrite-target: /
spec:
  ingressClassName: nginx
  rules:
    - host: foodhub.local
      http:
        paths:
          - path: /api
            pathType: Prefix
            backend:
              service:
                name: api-gateway
                port:
                  number: 8080
          - path: /
            pathType: Prefix
            backend:
              service:
                name: frontend
                port:
                  number: 80
```

- [ ] **Step 6: Commit**

```bash
git add k8s/
git commit -m "feat: Kubernetes manifests for production-grade deployment showcase"
```

---

### Task 2: GitHub Actions CI/CD

**Files:**
- Create: `.github/workflows/user-service.yml`
- Create: `.github/workflows/restaurant-service.yml`
- Create: `.github/workflows/order-service.yml`
- Create: `.github/workflows/notification-service.yml`

**Interfaces:**
- Consumes: Source code in each service directory
- Produces: CI/CD pipelines that run tests + build Docker images on push

- [ ] **Step 1: Create user-service workflow**

`.github/workflows/user-service.yml`:

```yaml
name: User Service CI

on:
  push:
    paths:
      - "services/user-service/**"
    branches: [main]
  pull_request:
    paths:
      - "services/user-service/**"

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          java-version: "17"
          distribution: "temurin"
          cache: "maven"
      - name: Run tests
        working-directory: services/user-service
        run: mvn test -B

  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v5
        with:
          context: services/user-service
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/foodhub-user-service:latest
```

- [ ] **Step 2: Create restaurant-service workflow**

`.github/workflows/restaurant-service.yml`:

```yaml
name: Restaurant Service CI

on:
  push:
    paths:
      - "services/restaurant-service/**"
    branches: [main]
  pull_request:
    paths:
      - "services/restaurant-service/**"

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
          cache: "pip"
      - name: Install dependencies
        working-directory: services/restaurant-service
        run: pip install -r requirements.txt
      - name: Run tests
        working-directory: services/restaurant-service
        run: pytest tests/ -v

  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v5
        with:
          context: services/restaurant-service
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/foodhub-restaurant-service:latest
```

- [ ] **Step 3: Create order-service workflow**

`.github/workflows/order-service.yml`:

```yaml
name: Order Service CI

on:
  push:
    paths:
      - "services/order-service/**"
    branches: [main]
  pull_request:
    paths:
      - "services/order-service/**"

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-java@v4
        with:
          java-version: "17"
          distribution: "temurin"
          cache: "maven"
      - name: Run tests
        working-directory: services/order-service
        run: mvn test -B

  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v5
        with:
          context: services/order-service
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/foodhub-order-service:latest
```

- [ ] **Step 4: Create notification-service workflow**

`.github/workflows/notification-service.yml`:

```yaml
name: Notification Service CI

on:
  push:
    paths:
      - "services/notification-service/**"
    branches: [main]
  pull_request:
    paths:
      - "services/notification-service/**"

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.11"
          cache: "pip"
      - name: Install dependencies
        working-directory: services/notification-service
        run: pip install -r requirements.txt
      - name: Run tests
        working-directory: services/notification-service
        run: pytest tests/ -v

  build:
    needs: test
    runs-on: ubuntu-latest
    if: github.ref == 'refs/heads/main'
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v5
        with:
          context: services/notification-service
          push: true
          tags: ghcr.io/${{ github.repository_owner }}/foodhub-notification-service:latest
```

- [ ] **Step 5: Commit**

```bash
git add .github/
git commit -m "feat: GitHub Actions CI/CD pipelines for all services"
```

---
