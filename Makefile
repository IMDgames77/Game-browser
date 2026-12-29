# الحل النهائي لمشكلة ICU في PkgTool.Core
export DOTNET_SYSTEM_GLOBALIZATION_INVARIANT := 1

TITLE      ?= PS4 Web App
VERSION    ?= 01.00
TITLE_ID   ?= WEBX00001
CONTENT_ID ?= IV0000-$(TITLE_ID)_00-WEBAPP0000000000

LIBS      := -lc -lkernel -lc++ -lSceSystemService -lSceUserService
TOOLCHAIN := $(OO_PS4_TOOLCHAIN)
SRCDIR    := src
INTDIR    := build
CFILES    := $(wildcard $(SRCDIR)/*.c)
OBJS      := $(patsubst $(SRCDIR)/%.c,$(INTDIR)/%.o,$(CFILES))

CFLAGS  := --target=x86_64-pc-freebsd12-elf -fPIC -funwind-tables -O2 -c \
           -isysroot $(TOOLCHAIN) -isystem $(TOOLCHAIN)/include
LDFLAGS := -m elf_x86_64 -pie --script $(TOOLCHAIN)/link.x --eh-frame-hdr \
           -L$(TOOLCHAIN)/lib $(LIBS) $(TOOLCHAIN)/lib/crt1.o

CC      := clang
LD      := ld.lld
BIN     := $(TOOLCHAIN)/bin/linux
_unused := $(shell mkdir -p $(INTDIR) sce_sys sce_module sce_sys/about)

all: $(CONTENT_ID).pkg

# 1. نسخ وحدات النظام الضرورية من سلسلة الأدوات
sce_module/libc.prx:
	mkdir -p sce_module
	cp -f $(TOOLCHAIN)/src/modules/libc.prx $@

sce_module/libSceFios2.prx:
	mkdir -p sce_module
	cp -f $(TOOLCHAIN)/src/modules/libSceFios2.prx $@

# 2. نسخ ملف حقوق النشر (right.sprx)
sce_sys/about/right.sprx:
	mkdir -p sce_sys/about
	cp -f $(TOOLCHAIN)/src/modules/right.sprx $@

# 3. بناء الحزمة النهائية مع تضمين جميع الملفات
$(CONTENT_ID).pkg: pkg.gp4
	$(BIN)/PkgTool.Core pkg_build $< .

pkg.gp4: eboot.bin sce_sys/param.sfo sce_sys/icon0.png url.txt \
         sce_module/libc.prx sce_module/libSceFios2.prx sce_sys/about/right.sprx
	$(BIN)/create-gp4 -out $@ --content-id=$(CONTENT_ID) --files "$^"

# 4. إنشاء ملف param.sfo (الإعدادات صحيحة)
sce_sys/param.sfo: Makefile
	$(BIN)/PkgTool.Core sfo_new $@
	$(BIN)/PkgTool.Core sfo_setentry $@ APP_TYPE  --type Integer --maxsize 4  --value 1
	$(BIN)/PkgTool.Core sfo_setentry $@ APP_VER   --type Utf8    --maxsize 8  --value '$(VERSION)'
	$(BIN)/PkgTool.Core sfo_setentry $@ ATTRIBUTE --type Integer --maxsize 4  --value 0
	$(BIN)/PkgTool.Core sfo_setentry $@ CATEGORY  --type Utf8    --maxsize 4  --value 'gd'
	$(BIN)/PkgTool.Core sfo_setentry $@ CONTENT_ID --type Utf8   --maxsize 48 --value '$(CONTENT_ID)'
	$(BIN)/PkgTool.Core sfo_setentry $@ DOWNLOAD_DATA_SIZE --type Integer --maxsize 4 --value 0
	$(BIN)/PkgTool.Core sfo_setentry $@ SYSTEM_VER --type Integer --maxsize 4 --value 0
	$(BIN)/PkgTool.Core sfo_setentry $@ TITLE     --type Utf8    --maxsize 128 --value '$(TITLE)'
	$(BIN)/PkgTool.Core sfo_setentry $@ TITLE_ID  --type Utf8    --maxsize 12 --value '$(TITLE_ID)'
	$(BIN)/PkgTool.Core sfo_setentry $@ VERSION   --type Utf8    --maxsize 8  --value '$(VERSION)'

# 5. إنشاء eboot.bin بصيغة FSELF موقعة
eboot.bin: $(OBJS)
	$(LD) $(OBJS) -o $(INTDIR)/app.elf $(LDFLAGS)
	$(BIN)/create-fself -in=$(INTDIR)/app.elf -out=$(INTDIR)/app.oelf \
		--eboot "eboot.bin" --paid 0x3800000000000011

$(INTDIR)/%.o: $(SRCDIR)/%.c
	$(CC) $(CFLAGS) -o $@ $<

clean:
	rm -rf $(INTDIR) *.pkg pkg.gp4 eboot.bin sce_sys/param.sfo sce_module sce_sys/about
