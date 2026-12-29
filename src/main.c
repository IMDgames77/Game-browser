#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <unistd.h>
#include <sys/stat.h>
#include <orbis/libkernel.h>
#include <orbis/SystemService.h>
#include <orbis/UserService.h>

#define ORBISWEB "WISP00001"
#define SYSWEB   "NPXS20001"

typedef struct { char pad[45]; char message[3075]; } notify_t;
int sceKernelSendNotificationRequest(int, notify_t *, size_t, int);

static void notify(const char *msg) {
    notify_t n; memset(&n, 0, sizeof(n));
    strncpy(n.message, msg, sizeof(n.message) - 1);
    sceKernelSendNotificationRequest(0, &n, sizeof(n), 0);
}

static int read_url(char *out, size_t cap) {
    FILE *f = fopen("/app0/url.txt", "r");
    if (!f) return -1;
    size_t n = fread(out, 1, cap - 1, f);
    fclose(f);
    out[n] = 0;
    while (n && (out[n-1] == '\n' || out[n-1] == '\r' || out[n-1] == ' ')) out[--n] = 0;
    return n ? 0 : -1;
}

/* يضبط صفحة البداية لـ OrbisWeb مع الاحتفاظ بنسخة احتياطية من الإعدادات */
static void set_home(const char *url) {
    mkdir("/data/Wisp", 0777);
    char old[8192] = {0};
    FILE *f = fopen("/data/Wisp/settings.txt", "r");
    if (f) { fread(old, 1, sizeof(old) - 1, f); fclose(f);
             FILE *b = fopen("/data/Wisp/settings.bak", "w");
             if (b) { fputs(old, b); fclose(b); } }

    FILE *o = fopen("/data/Wisp/settings.txt", "w");
    if (!o) return;
    char *line = strtok(old, "\n");
    while (line) {
        if (strncmp(line, "home", 4) != 0) fprintf(o, "%s\n", line);
        line = strtok(NULL, "\n");
    }
    fprintf(o, "home=%s\n", url);
    fclose(o);
}

int main(void) {
    char url[2048];
    sceSystemServiceHideSplashScreen();
    sceUserServiceInitialize(NULL);

    if (read_url(url, sizeof(url)) != 0) {
        notify("url.txt مفقود داخل الحزمة");
        sceKernelSleep(4);
        return 1;
    }

    const char *argv[2] = { url, NULL };
    set_home(url);

    if (sceSystemServiceLaunchApp(ORBISWEB, argv, NULL) >= 0) return 0;

    notify("OrbisWeb غير مثبت — فتح متصفح النظام");
    if (sceSystemServiceLaunchApp(SYSWEB, argv, NULL) >= 0) return 0;

    notify("تعذّر فتح أي متصفح");
    sceKernelSleep(4);
    return 1;
}
