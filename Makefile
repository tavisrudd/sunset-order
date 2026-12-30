# toolchain/ holds only the flake files, so Nix does not copy the paper into its store.
BUILD = nix develop 'path:./toolchain\#manuscript-pdf' --command python3 verification/build.py

.PHONY: all check manuscript visual update
all: check
check:
	$(BUILD) all
manuscript:
	$(BUILD) manuscript
visual:
	$(BUILD) visual
update:
	$(BUILD) all --update
