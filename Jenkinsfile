// MARKFLOW AI — Declarative CI/CD Pipeline
// Supports Windows & Linux Jenkins agents, GitHub webhooks, Jest CI reports,
// Docker image validation, and opt-in Render/Vercel deploy hooks without duplicating native GitHub auto-deploys.

def runCrossPlatform(String cmd) {
    if (isUnix()) {
        sh cmd
    } else {
        bat cmd
    }
}

def sanitizeTag(String raw) {
    return (raw ?: 'detached')
        .replaceAll('origin/', '')
        .replaceAll(/[^a-zA-Z0-9._-]/, '-')
        .toLowerCase()
}

def resolveDockerDir() {
    if (isUnix()) {
        def dockerBin = sh(script: 'command -v docker || true', returnStdout: true).trim()
        if (!dockerBin) {
            return ''
        }
        return sh(script: "dirname \"${dockerBin}\"", returnStdout: true).trim()
    }

    def winCmd = '''@powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -Command "$dirs = @(); if ($env:DOCKER_BIN_DIR) { $dirs += $env:DOCKER_BIN_DIR }; $dirs += ([Environment]::GetEnvironmentVariable('Path','Machine') -split ';'); $dirs += ($env:PATH -split ';'); $dirs += @('C:\\Program Files\\Docker\\Docker\\resources\\bin'); if (Test-Path 'C:\\Users') { foreach ($u in [System.IO.Directory]::GetDirectories('C:\\Users')) { $dirs += (Join-Path $u 'AppData\\Local\\Programs\\DockerDesktop\\resources\\bin'); $dirs += (Join-Path $u 'AppData\\Local\\Docker\\resources\\bin') } }; foreach ($d in $dirs) { $c = ($d -as [string]); if ($c) { $c = $c.Trim().Trim([char]34); if ($c -and [System.IO.File]::Exists((Join-Path $c 'docker.exe'))) { Write-Output $c; break } } }"'''
    def lines = bat(script: winCmd, returnStdout: true).readLines().findAll { it?.trim() }
    return lines ? lines.last().trim() : ''
}

pipeline {
    agent any

    options {
        timeout(time: 30, unit: 'MINUTES')
        timestamps()
        disableConcurrentBuilds()
        buildDiscarder(logRotator(numToKeepStr: '20', artifactNumToKeepStr: '10'))
    }

    triggers {
        githubPush()
    }

    parameters {
        booleanParam(
            name: 'RUN_BACKEND_TESTS',
            defaultValue: true,
            description: 'Run backend Jest + Supertest suite (requires reachable MongoDB test URI)'
        )
        booleanParam(
            name: 'RUN_DOCKER_BUILD',
            defaultValue: true,
            description: 'Build backend and frontend Docker images using existing Dockerfiles'
        )
        booleanParam(
            name: 'PUSH_DOCKER_IMAGES',
            defaultValue: false,
            description: 'Push tagged images only when DOCKER_REGISTRY and Jenkins registry credentials are configured'
        )
        booleanParam(
            name: 'TRIGGER_DEPLOY_HOOKS',
            defaultValue: false,
            description: 'Opt-in only on main: trigger Render/Vercel deploy hooks (keep false if native GitHub auto-deploy is active)'
        )
        string(
            name: 'VITE_API_BASE_URL',
            defaultValue: '/api',
            description: 'Frontend API base URL baked into Vite bundle / frontend Docker image'
        )
    }

    environment {
        CI = 'true'
        BACKEND_IMAGE_NAME = 'markflow-ai-backend'
        FRONTEND_IMAGE_NAME = 'markflow-ai-frontend'
    }

    stages {
        stage('Checkout') {
            steps {
                script {
                    checkout scm

                    if (isUnix()) {
                        env.GIT_COMMIT_SHORT = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                        env.GIT_BRANCH_NAME = env.BRANCH_NAME ?: sh(script: 'git rev-parse --abbrev-ref HEAD', returnStdout: true).trim()
                    } else {
                        env.GIT_COMMIT_SHORT = bat(script: '@git rev-parse --short HEAD', returnStdout: true).trim()
                        env.GIT_BRANCH_NAME = env.BRANCH_NAME ?: bat(script: '@git rev-parse --abbrev-ref HEAD', returnStdout: true).trim()
                    }

                    def safeBranch = sanitizeTag(env.GIT_BRANCH_NAME)
                    env.IMAGE_TAG = "${safeBranch}-${env.GIT_COMMIT_SHORT}-b${env.BUILD_NUMBER}"

                    echo "Checked out branch '${env.GIT_BRANCH_NAME}' at commit '${env.GIT_COMMIT_SHORT}' (tag: ${env.IMAGE_TAG})"
                }
            }
        }

        stage('Environment Validation') {
            steps {
                script {
                    echo 'Validating Node.js, npm, and MARKFLOW AI repository structure...'
                    if (isUnix()) {
                        sh 'node -v && npm -v'
                    } else {
                        bat "node -v\r\ncall npm -v"
                    }

                    def requiredFiles = [
                        'backend/package.json',
                        'backend/package-lock.json',
                        'backend/tsconfig.json',
                        'backend/jest.config.cjs',
                        'backend/Dockerfile',
                        'backend/.dockerignore',
                        'frontend/package.json',
                        'frontend/package-lock.json',
                        'frontend/vite.config.ts',
                        'frontend/Dockerfile',
                        'frontend/.dockerignore',
                        'docker-compose.yml',
                        '.env.example',
                        'docs/DEPLOYMENT.md'
                    ]

                    def missing = requiredFiles.findAll { !fileExists(it) }
                    if (!missing.isEmpty()) {
                        error("Missing required repository files for CI/CD: ${missing.join(', ')}")
                    }

                    // Ensure secrets are never leaked into Docker contexts
                    if (fileExists('backend/.env') || fileExists('frontend/.env') || fileExists('.env')) {
                        echo 'Notice: Local .env file detected in workspace. Existing .dockerignore excludes .env files from Docker builds.'
                    }
                    echo 'Environment and project configuration validated successfully.'
                }
            }
        }

        stage('Backend Dependency Installation') {
            steps {
                dir('backend') {
                    script {
                        echo 'Installing backend dependencies with npm ci...'
                        runCrossPlatform('npm ci --no-audit --no-fund')
                    }
                }
            }
        }

        stage('Backend Build') {
            steps {
                dir('backend') {
                    script {
                        echo 'Compiling backend TypeScript sources (npm run build)...'
                        runCrossPlatform('npm run build')
                    }
                }
            }
        }

        stage('Backend Tests') {
            when {
                expression { return params.RUN_BACKEND_TESTS == true }
            }
            steps {
                dir('backend') {
                    script {
                        def testMongoUri = env.MONGO_URI_TEST ?: 'mongodb://127.0.0.1:27017/markflow_ai_test'

                        // Allow overriding MONGO_URI_TEST via optional Jenkins Secret Text credential without printing it
                        try {
                            withCredentials([string(credentialsId: 'markflow-mongo-uri-test', variable: 'CRED_MONGO_URI_TEST')]) {
                                if (env.CRED_MONGO_URI_TEST?.trim()) {
                                    testMongoUri = env.CRED_MONGO_URI_TEST.trim()
                                }
                            }
                        } catch (Exception ignored) {
                            // Optional Jenkins credential not configured; falling back to default local/agent MongoDB test URI
                        }

                        withEnv([
                            'NODE_ENV=test',
                            "MONGO_URI_TEST=${testMongoUri}"
                        ]) {
                            if (isUnix()) {
                                sh 'mkdir -p reports && npm run test:ci'
                            } else {
                                bat "if not exist reports mkdir reports\r\ncall npm run test:ci"
                            }
                        }
                    }
                }
            }
            post {
                always {
                    script {
                        if (fileExists('backend/reports/junit.xml')) {
                            junit testResults: 'backend/reports/junit.xml', allowEmptyResults: true
                        }
                        archiveArtifacts artifacts: 'backend/reports/**', allowEmptyArchive: true, fingerprint: true
                    }
                }
            }
        }

        stage('Frontend Dependency Installation') {
            steps {
                dir('frontend') {
                    script {
                        echo 'Installing frontend dependencies with npm ci...'
                        runCrossPlatform('npm ci --no-audit --no-fund')
                    }
                }
            }
        }

        stage('Frontend Build') {
            steps {
                dir('frontend') {
                    script {
                        echo 'Building frontend production bundle (npm run build)...'
                        withEnv(["VITE_API_BASE_URL=${params.VITE_API_BASE_URL}"]) {
                            runCrossPlatform('npm run build')
                        }
                    }
                }
            }
        }

        stage('Docker Build') {
            when {
                expression { return params.RUN_DOCKER_BUILD == true }
            }
            steps {
                script {
                    echo 'Checking Docker CLI availability on build agent...'
                    def dockerDir = resolveDockerDir()
                    if (!dockerDir) {
                        echo '[Docker Diagnostic] Docker CLI available: NO'
                        error(
                            '[Docker Diagnostic] Failed due to missing Docker CLI / PATH configuration. ' +
                            'Could not locate docker executable in PATH, Program Files, or C:\\Users\\*\\AppData\\Local\\Programs\\DockerDesktop\\resources\\bin. ' +
                            'Add the Docker bin directory to System PATH or set DOCKER_BIN_DIR in Jenkins global environment variables (or run with RUN_DOCKER_BUILD=false).'
                        )
                    }
                    echo "[Docker Diagnostic] Docker CLI available: YES (resolved directory: ${dockerDir})"

                    withEnv(["PATH+DOCKER=${dockerDir}"]) {
                        try {
                            runCrossPlatform('docker --version')
                        } catch (err) {
                            error(
                                "[Docker Diagnostic] PATH/invocation failure: Docker directory '${dockerDir}' was added to PATH, " +
                                "but running 'docker --version' failed (${err.message}). Verify executable permissions for the Jenkins service account."
                            )
                        }

                        try {
                            def serverVersion = ''
                            if (isUnix()) {
                                serverVersion = sh(script: 'docker info --format "{{.ServerVersion}}"', returnStdout: true).trim()
                            } else {
                                serverVersion = bat(script: '@docker info --format "{{.ServerVersion}}"', returnStdout: true).trim()
                            }
                            echo "[Docker Diagnostic] Docker daemon reachable (ServerVersion: ${serverVersion})."
                        } catch (err) {
                            error(
                                "[Docker Diagnostic] Docker daemon/permission failure: Docker CLI at '${dockerDir}' works, " +
                                "but 'docker info --format \"{{.ServerVersion}}\"' failed (${err.message}). " +
                                'On Windows, this indicates Docker Desktop is stopped or the Jenkins Windows service (LocalSystem) lacks permission to access the Docker Desktop named pipe (dockerDesktopLinuxEngine) / docker-users access.'
                            )
                        }

                        echo "Building backend and frontend Docker images for tag '${env.IMAGE_TAG}'..."
                        runCrossPlatform("docker build -f backend/Dockerfile -t ${env.BACKEND_IMAGE_NAME}:${env.IMAGE_TAG} -t ${env.BACKEND_IMAGE_NAME}:${env.GIT_COMMIT_SHORT} ./backend")
                        runCrossPlatform("docker build -f frontend/Dockerfile --build-arg \"VITE_API_BASE_URL=${params.VITE_API_BASE_URL}\" -t ${env.FRONTEND_IMAGE_NAME}:${env.IMAGE_TAG} -t ${env.FRONTEND_IMAGE_NAME}:${env.GIT_COMMIT_SHORT} ./frontend")

                        if (params.PUSH_DOCKER_IMAGES == true) {
                            if (env.DOCKER_REGISTRY?.trim() && env.DOCKER_REGISTRY_CREDS_ID?.trim()) {
                                docker.withRegistry("https://${env.DOCKER_REGISTRY.trim()}", env.DOCKER_REGISTRY_CREDS_ID.trim()) {
                                    runCrossPlatform("docker tag ${env.BACKEND_IMAGE_NAME}:${env.IMAGE_TAG} ${env.DOCKER_REGISTRY.trim()}/${env.BACKEND_IMAGE_NAME}:${env.IMAGE_TAG}")
                                    runCrossPlatform("docker push ${env.DOCKER_REGISTRY.trim()}/${env.BACKEND_IMAGE_NAME}:${env.IMAGE_TAG}")
                                    runCrossPlatform("docker tag ${env.FRONTEND_IMAGE_NAME}:${env.IMAGE_TAG} ${env.DOCKER_REGISTRY.trim()}/${env.FRONTEND_IMAGE_NAME}:${env.IMAGE_TAG}")
                                    runCrossPlatform("docker push ${env.DOCKER_REGISTRY.trim()}/${env.FRONTEND_IMAGE_NAME}:${env.IMAGE_TAG}")
                                }
                            } else {
                                echo 'PUSH_DOCKER_IMAGES is true, but DOCKER_REGISTRY and DOCKER_REGISTRY_CREDS_ID are not both configured. Skipping image push.'
                            }
                        } else {
                            echo 'Registry push skipped (CI validation mode: images built and tagged locally without pushing).'
                        }
                    }
                }
            }
        }

        stage('Deploy (Opt-In Hook)') {
            when {
                allOf {
                    expression { return params.TRIGGER_DEPLOY_HOOKS == true }
                    expression {
                        def b = (env.GIT_BRANCH_NAME ?: '').replaceAll('origin/', '')
                        return b == 'main' || b == 'master'
                    }
                }
            }
            steps {
                script {
                    echo 'TRIGGER_DEPLOY_HOOKS is enabled on primary branch. Checking for explicit Jenkins deploy hook credentials...'
                    def triggeredAny = false

                    try {
                        withCredentials([string(credentialsId: 'markflow-render-deploy-hook', variable: 'RENDER_HOOK_URL')]) {
                            if (env.RENDER_HOOK_URL?.trim()) {
                                echo 'Triggering Render backend deploy hook...'
                                if (isUnix()) {
                                    sh 'curl -fsS -X POST "$RENDER_HOOK_URL" > /dev/null'
                                } else {
                                    powershell 'Invoke-RestMethod -Method Post -Uri $env:RENDER_HOOK_URL | Out-Null'
                                }
                                triggeredAny = true
                            }
                        }
                    } catch (Exception ignored) {
                        echo 'Render deploy hook credential (markflow-render-deploy-hook) not configured; skipping Render hook.'
                    }

                    try {
                        withCredentials([string(credentialsId: 'markflow-vercel-deploy-hook', variable: 'VERCEL_HOOK_URL')]) {
                            if (env.VERCEL_HOOK_URL?.trim()) {
                                echo 'Triggering Vercel frontend deploy hook...'
                                if (isUnix()) {
                                    sh 'curl -fsS -X POST "$VERCEL_HOOK_URL" > /dev/null'
                                } else {
                                    powershell 'Invoke-RestMethod -Method Post -Uri $env:VERCEL_HOOK_URL | Out-Null'
                                }
                                triggeredAny = true
                            }
                        }
                    } catch (Exception ignored) {
                        echo 'Vercel deploy hook credential (markflow-vercel-deploy-hook) not configured; skipping Vercel hook.'
                    }

                    if (!triggeredAny) {
                        echo 'No deploy hooks configured. Assuming Vercel & Render deploy via GitHub integration.'
                    }
                }
            }
        }

        stage('Pipeline Summary') {
            steps {
                script {
                    echo "===================================================="
                    echo "MARKFLOW AI CI/CD Pipeline Summary"
                    echo "===================================================="
                    echo "Build Number : #${env.BUILD_NUMBER}"
                    echo "Branch       : ${env.GIT_BRANCH_NAME}"
                    echo "Commit       : ${env.GIT_COMMIT_SHORT}"
                    echo "Image Tag    : ${env.IMAGE_TAG}"
                    echo "Backend Test : ${params.RUN_BACKEND_TESTS ? 'Executed' : 'Skipped by parameter'}"
                    echo "Docker Build : ${params.RUN_DOCKER_BUILD ? 'Built backend & frontend images' : 'Skipped by parameter'}"
                    echo "Deploy Hooks : ${params.TRIGGER_DEPLOY_HOOKS ? 'Checked' : 'Disabled (preserving GitHub auto-deploy)'}"
                    echo "===================================================="
                }
            }
        }
    }

    post {
        always {
            script {
                echo "Build #${env.BUILD_NUMBER} (${env.GIT_BRANCH_NAME ?: 'unknown'} @ ${env.GIT_COMMIT_SHORT ?: 'unknown'}) finished with result: ${currentBuild.currentResult}"
                // Safe workspace cleanup of temporary build outputs without deleting MongoDB/Docker volumes or containers
                if (fileExists('backend/dist')) {
                    echo 'Cleaning temporary TypeScript dist output from workspace...'
                    dir('backend') {
                        if (isUnix()) {
                            sh 'rm -rf dist'
                        } else {
                            bat 'if exist dist rmdir /s /q dist'
                        }
                    }
                }
                if (fileExists('frontend/dist')) {
                    echo 'Cleaning temporary Vite dist output from workspace...'
                    dir('frontend') {
                        if (isUnix()) {
                            sh 'rm -rf dist'
                        } else {
                            bat 'if exist dist rmdir /s /q dist'
                        }
                    }
                }
            }
        }
        success {
            echo "MARKFLOW AI CI pipeline succeeded for commit ${env.GIT_COMMIT_SHORT ?: 'unknown'} (Build #${env.BUILD_NUMBER})."
        }
        failure {
            echo "MARKFLOW AI CI pipeline FAILED at commit ${env.GIT_COMMIT_SHORT ?: 'unknown'} (Build #${env.BUILD_NUMBER}). Review stage logs and archived backend/reports/jest-report.json."
        }
    }
}
