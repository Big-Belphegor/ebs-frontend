pipeline {
    agent any

    parameters {
        string(name: 'IMAGE_TAG', defaultValue: 'latest', description: '前端镜像标签')
        string(name: 'COMPOSE_FILE', defaultValue: '../docker-compose.yml',
               description: 'docker-compose.yml 路径（相对当前 workspace）')
    }

    stages {
        stage('获取代码') {
            steps {
                checkout scm
            }
        }

        stage('编译') {
            steps {
                // 用临时容器执行 npm 编译，产物 dist 映射到本地，供下一步 Dockerfile 的 COPY dist 使用
                sh '''
                    docker run --rm \
                      -v "$PWD":/app \
                      -w /app \
                      node:20-bookworm-slim \
                      sh -c "npm config set registry https://registry.npmmirror.com && npm ci && npm run build"
                '''
            }
        }

        stage('打镜像') {
            steps {
                sh "docker build -t ebs-frontend:${params.IMAGE_TAG} ."
            }
        }

        stage('部署') {
            steps {
                sh """
                    export FRONTEND_IMAGE_TAG=${params.IMAGE_TAG}
                    docker compose -f ${params.COMPOSE_FILE} up -d --force-recreate frontend
                """
            }
        }
    }
}
