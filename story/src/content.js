// Every word shown on screen. Facts come from the owner's real work; no internal addresses or host names.
// Chapters are keyed by `key` (not `id`, which is the Indonesian text). Each step lights up when the film reaches its
// time (0..1 of the chapter), so the list on screen follows the animation.
export const UI = {
  en: { play: "Play", pause: "Pause", prev: "Previous chapter", next: "Next chapter", lang: "Bahasa Indonesia", restart: "Play again",
    chapter: "Chapter", profile: "Profile and CV", loading: "Building the scene", start: "Play the walkthrough",
    keys: "Space: play or pause · ← →: chapters · L: language · F: full screen",
    noWebgl: "This browser cannot show the 3D scene, so here is the same story as text." },
  id: { play: "Putar", pause: "Jeda", prev: "Bab sebelumnya", next: "Bab berikutnya", lang: "English", restart: "Putar ulang",
    chapter: "Bab", profile: "Profil dan CV", loading: "Menyiapkan adegan", start: "Putar ceritanya",
    keys: "Spasi: putar atau jeda · ← →: pindah bab · L: bahasa · F: layar penuh",
    noWebgl: "Browser ini tidak bisa menampilkan adegan 3D, jadi berikut cerita yang sama dalam bentuk teks." },
};

export const LABELS = {
  en: { dev: "Developer", terraform: "Terraform", test: "Unit test", scan: "Security scan", smoke: "Smoke test", build: "Build image",
    harbor: "Harbor registry", values: "Values repo (Git)", argo: "ArgoCD", development: "Development", staging: "Staging", production: "Production",
    approval: "Approval", vault: "OpenBao secrets", leader: "PostgreSQL leader", standby: "Standby", nas: "Backup storage",
    restore: "Restore test", sqlserver: "SQL Server", aws: "AWS Jakarta", eks: "EKS (replicas 0)", ecr: "ECR", ec2: "PostgreSQL standby", users: "Users",
    onprem: "On-premises", pipeline: "GitLab CI pipeline", gitlabProject: "GitLab project", sonarProject: "SonarQube project", database: "Database",
    eksUp: "EKS (scaled up)", ec2Leader: "PostgreSQL (promoted)",
    srcDc: "Domain controllers", srcDns: "DNS and DHCP", srcSql: "SQL Server audit", srcK8s: "Kubernetes ingress",
    logstash: "Logstash", siem: "Elastic SIEM", soar: "Shuffle SOAR", alert: "Alert on WhatsApp",
    tagDev: "branch: development", tagStg: "merge request → staging", tagMain: "merge request: staging → main", tagRel: "release tag vX.Y.Z", tagPatch: "patch merge request from the bot" },
  id: { dev: "Developer", terraform: "Terraform", test: "Unit test", scan: "Scan keamanan", smoke: "Smoke test", build: "Build image",
    harbor: "Registry Harbor", values: "Repo values (Git)", argo: "ArgoCD", development: "Development", staging: "Staging", production: "Production",
    approval: "Approval", vault: "Secret di OpenBao", leader: "PostgreSQL leader", standby: "Standby", nas: "Penyimpanan backup",
    restore: "Uji restore", sqlserver: "SQL Server", aws: "AWS Jakarta", eks: "EKS (replicas 0)", ecr: "ECR", ec2: "Standby PostgreSQL", users: "Pengguna",
    onprem: "On-premises", pipeline: "Pipeline GitLab CI", gitlabProject: "Project GitLab", sonarProject: "Project SonarQube", database: "Database",
    eksUp: "EKS (replika naik)", ec2Leader: "PostgreSQL (dipromosikan)",
    srcDc: "Domain controller", srcDns: "DNS dan DHCP", srcSql: "Audit SQL Server", srcK8s: "Ingress Kubernetes",
    logstash: "Logstash", siem: "Elastic SIEM", soar: "Shuffle SOAR", alert: "Alert ke WhatsApp",
    tagDev: "branch: development", tagStg: "merge request → staging", tagMain: "merge request: staging → main", tagRel: "tag rilis vX.Y.Z", tagPatch: "merge request patch dari bot" },
};

export const CHAPTERS = [
  { key: "intro", seconds: 9,
    en: { title: "Muhammad Najib Fauzan", say: "Hi, I am Najib. Let me walk you through the platform I run.", body: "DevSecOps and platform engineer. This is the platform I build and run: how an application goes from a new idea to production, how it is kept secure, and how it survives a failure." },
    id: { title: "Muhammad Najib Fauzan", say: "Halo, saya Najib. Mari saya tunjukkan platform yang saya pegang.", body: "DevSecOps dan platform engineer. Ini platform yang saya bangun dan jalankan: bagaimana aplikasi berjalan dari ide baru sampai production, bagaimana ia dijaga keamanannya, dan bagaimana ia bertahan saat terjadi gangguan." } },

  { key: "overview", seconds: 50, tools: "GitLab CI · Harbor · ArgoCD · Kubernetes · Terraform · OpenBao · PostgreSQL · SQL Server · Elastic SIEM",
    en: { title: "What I run", body: "The delivery platform for the company's internal applications, part by part.", steps: [
      [0.02, "The pipeline. Every push is tested, scanned for secrets and vulnerable dependencies, then built into an image."],
      [0.13, "GitOps. The image tag is committed to Git, and ArgoCD makes the cluster match it."],
      [0.24, "Three Kubernetes clusters: development, staging and production."],
      [0.35, "Terraform. A new application is onboarded from one catalog file."],
      [0.46, "Secrets. They live in OpenBao and reach the pods through External Secrets."],
      [0.57, "Databases. PostgreSQL and SQL Server in production, with replication and daily backups."],
      [0.68, "Disaster recovery. A second site on AWS: EKS, ECR and a database standby."],
      [0.79, "Security monitoring. An Elastic SIEM with 85 detection rules and automated triage."],
      [0.9, "All of it is code in Git, so every change is reviewed and can be rolled back."]] },
    id: { title: "Yang saya pegang", body: "Platform delivery untuk aplikasi internal perusahaan, bagian demi bagian.", steps: [
      [0.02, "Pipeline. Setiap push diuji, dipindai dari secret dan dependency yang rentan, lalu dibangun menjadi image."],
      [0.13, "GitOps. Tag image di-commit ke Git, dan ArgoCD menyamakan cluster dengan isinya."],
      [0.24, "Tiga cluster Kubernetes: development, staging dan production."],
      [0.35, "Terraform. Aplikasi baru di-onboard dari satu file katalog."],
      [0.46, "Secret. Disimpan di OpenBao dan sampai ke pod lewat External Secrets."],
      [0.57, "Database. PostgreSQL dan SQL Server di production, dengan replikasi dan backup harian."],
      [0.68, "Disaster recovery. Site kedua di AWS: EKS, ECR dan standby database."],
      [0.79, "Pemantauan keamanan. Elastic SIEM dengan 85 rule deteksi dan triage otomatis."],
      [0.9, "Semuanya berupa kode di Git, jadi setiap perubahan direview dan bisa di-rollback."]] } },

  { key: "onboard", seconds: 18, tools: "Terraform · GitLab · Harbor · SonarQube · OpenBao · PostgreSQL",
    en: { title: "A new application starts as one file", body: "It used to be about twelve manual steps. Now it is one merge request.", steps: [
      [0.02, "The developer adds one catalog file in a merge request"], [0.16, "Terraform shows the plan, and a reviewer reads it"],
      [0.39, "GitLab project with protected branches, and a SonarQube project"], [0.65, "Harbor project for the images"], [0.78, "Secrets in OpenBao and a new database"]] },
    id: { title: "Aplikasi baru dimulai dari satu file", body: "Dulu sekitar dua belas langkah manual. Sekarang satu merge request.", steps: [
      [0.02, "Developer menambah satu file katalog lewat merge request"], [0.16, "Terraform menampilkan plan, lalu reviewer membacanya"],
      [0.39, "Project GitLab dengan branch terproteksi, dan project SonarQube"], [0.65, "Project Harbor untuk image"], [0.78, "Secret di OpenBao dan database baru"]] } },

  { key: "push", seconds: 26, tools: "GitLab CI · SonarQube · gitleaks · Trivy · Docker · Harbor · ArgoCD",
    en: { title: "A push to the development branch", body: "Follow the orange ball in the pipe: it is the application.", steps: [
      [0.0, "The developer merges into the branch development"], [0.1, "Unit tests for back end and front end"],
      [0.22, "Scans: SonarQube quality gate, gitleaks for secrets, Trivy for dependencies"], [0.34, "Smoke test: the app boots with its own database and must answer /up"],
      [0.46, "The Docker image is built"], [0.58, "The image is pushed to Harbor and scanned again"], [0.68, "The new image tag is committed to the values repo"],
      [0.77, "ArgoCD sees the commit"], [0.87, "Development cluster: pods are replaced one at a time"]] },
    id: { title: "Push ke branch development", body: "Ikuti bola oranye di dalam pipa: itu aplikasinya.", steps: [
      [0.0, "Developer merge ke branch development"], [0.1, "Unit test untuk back end dan front end"],
      [0.22, "Scan: quality gate SonarQube, gitleaks untuk secret, Trivy untuk dependency"], [0.34, "Smoke test: aplikasi dinyalakan dengan database sendiri dan harus menjawab /up"],
      [0.46, "Image Docker dibuat"], [0.58, "Image dikirim ke Harbor dan dipindai lagi"], [0.68, "Tag image baru di-commit ke repo values"],
      [0.77, "ArgoCD melihat commit itu"], [0.87, "Cluster development: pod diganti satu per satu"]] } },

  { key: "promote", seconds: 26, tools: "GitLab merge request · semantic-release · ArgoCD · Helm · rolling update",
    en: { title: "From staging to production", body: "Promotion is a merge request. Production also needs people to say yes.", steps: [
      [0.02, "Merge request development → staging: the same pipeline runs, and here a leaked secret blocks it"], [0.24, "ArgoCD syncs the staging cluster"],
      [0.42, "Merge request staging → main"], [0.62, "Approval from business, infrastructure and security"],
      [0.73, "semantic-release creates the tag vX.Y.Z and the production image"], [0.84, "Production: rolling update; a rollback is a revert"],
      [0.94, "The same tag is written for the DR site on AWS"]] },
    id: { title: "Dari staging ke production", body: "Promosi adalah merge request. Production juga butuh persetujuan orang.", steps: [
      [0.02, "Merge request development → staging: pipeline yang sama berjalan, dan di sini secret yang bocor memblokir"], [0.24, "ArgoCD menyinkronkan cluster staging"],
      [0.42, "Merge request staging → main"], [0.62, "Approval dari bisnis, infrastruktur dan security"],
      [0.73, "semantic-release membuat tag vX.Y.Z dan image production"], [0.84, "Production: rolling update; rollback tinggal revert"],
      [0.94, "Tag yang sama ditulis untuk site DR di AWS"]] } },

  { key: "secrets", seconds: 18, tools: "OpenBao · External Secrets Operator · Trivy · dependency bot · Harbor",
    en: { title: "Secrets and patching", body: "Security that does not wait for a person.", steps: [
      [0.03, "Secrets live in OpenBao, never in Git"], [0.2, "Each cluster reads only the paths of its own environment"],
      [0.4, "Pods receive them as Kubernetes Secrets"], [0.6, "A bot opens merge requests for vulnerable dependencies"],
      [0.82, "Production images are patched on a schedule, with a health check and automatic rollback"]] },
    id: { title: "Secret dan patching", body: "Keamanan yang tidak menunggu orang.", steps: [
      [0.03, "Secret disimpan di OpenBao, tidak pernah di Git"], [0.2, "Tiap cluster hanya bisa membaca path lingkungannya sendiri"],
      [0.4, "Pod menerimanya sebagai Kubernetes Secret"], [0.6, "Bot membuka merge request untuk dependency yang rentan"],
      [0.82, "Image production ditambal terjadwal, dengan health check dan rollback otomatis"]] } },

  { key: "database", seconds: 20, tools: "PostgreSQL · Patroni · pgBackRest · pg_dump · SQL Server · NAS",
    en: { title: "Databases: replication, backup, restore", body: "A backup only counts once it has been restored.", steps: [
      [0.02, "Replication: the PostgreSQL leader streams every change to a standby (Patroni)"], [0.26, "Daily backup: pgBackRest plus a dump per database"],
      [0.4, "SQL Server: full, differential and log backups"], [0.62, "Restore: a backup is restored into a test database"], [0.9, "Restore verified"]] },
    id: { title: "Database: replikasi, backup, restore", body: "Backup baru dianggap ada kalau sudah pernah di-restore.", steps: [
      [0.02, "Replikasi: PostgreSQL leader mengalirkan setiap perubahan ke standby (Patroni)"], [0.26, "Backup harian: pgBackRest ditambah dump per database"],
      [0.4, "SQL Server: backup full, differential dan log"], [0.62, "Restore: backup di-restore ke database uji"], [0.9, "Restore terverifikasi"]] } },

  { key: "dr", seconds: 22, tools: "AWS EKS · ECR · EC2 · EFS · ArgoCD hub and spoke · Harbor replication",
    en: { title: "Disaster recovery on AWS", body: "Pilot light: defined and ready, switched on only when needed.", steps: [
      [0.02, "ArgoCD keeps the same applications defined on EKS, at zero replicas"], [0.14, "Release images are copied from Harbor to ECR"],
      [0.26, "The database has a standby on AWS"], [0.48, "Failover drill: the primary site is lost"],
      [0.6, "Replicas are scaled up through ArgoCD"], [0.72, "The database standby is promoted"], [0.84, "User traffic is switched to AWS"]] },
    id: { title: "Disaster recovery di AWS", body: "Pilot light: terdefinisi dan siap, dinyalakan hanya saat dibutuhkan.", steps: [
      [0.02, "ArgoCD menjaga aplikasi yang sama terdefinisi di EKS, dengan replicas nol"], [0.14, "Image rilis disalin dari Harbor ke ECR"],
      [0.26, "Database punya standby di AWS"], [0.48, "Simulasi failover: site utama hilang"],
      [0.6, "Replika dinaikkan lewat ArgoCD"], [0.72, "Standby database dipromosikan"], [0.84, "Trafik pengguna dipindahkan ke AWS"]] } },

  { key: "siem", seconds: 20, tools: "Elastic SIEM · Logstash · Kibana · Shuffle SOAR · Active Directory audit policy",
    en: { title: "Rebuilding the SIEM", body: "From 4 detection rules to 85, with 28 written for this environment.", steps: [
      [0.02, "New log sources: domain controllers, DNS and DHCP, SQL Server audit, Kubernetes ingress"], [0.2, "Logstash parses the events; a tuned audit policy cut domain-controller log volume by 41 to 48 percent"],
      [0.42, "A detection rule matches"], [0.5, "Shuffle SOAR triages the alert and adds context"], [0.78, "The team gets the alert on WhatsApp"],
      [0.9, "Result: it caught real Microsoft 365 account compromises"]] },
    id: { title: "Membangun ulang SIEM", body: "Dari 4 rule deteksi menjadi 85, 28 di antaranya ditulis khusus untuk lingkungan ini.", steps: [
      [0.02, "Sumber log baru: domain controller, DNS dan DHCP, audit SQL Server, ingress Kubernetes"], [0.2, "Logstash mengurai event; audit policy yang dirapikan menurunkan volume log domain controller 41 sampai 48 persen"],
      [0.42, "Sebuah rule deteksi cocok"], [0.5, "Shuffle SOAR memilah alert dan menambah konteks"], [0.78, "Tim menerima alert di WhatsApp"],
      [0.9, "Hasilnya: akun Microsoft 365 yang benar-benar dibobol berhasil terdeteksi"]] } },

  { key: "outro", seconds: 9,
    en: { title: "Thank you", say: "That is the platform. Which part would you like to go deeper into?", body: "Happy to go deeper into any part: the pipeline, GitOps, security, the databases or disaster recovery.", contact: true },
    id: { title: "Terima kasih", say: "Itu platformnya. Bagian mana yang ingin didalami?", body: "Saya senang kalau ada bagian yang ingin didalami: pipeline, GitOps, keamanan, database atau disaster recovery.", contact: true } },
];
