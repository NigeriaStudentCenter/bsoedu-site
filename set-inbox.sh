#!/bin/sh
# Asks for the enquiry inbox and saves it as BSOE_CONTACT_EMAIL in ~/.zshrc, so site builds can switch the form on.
# The address is typed by you here; it is never written into the site's source files.
printf 'Enquiry inbox for bsoedu.org (the address that should receive enquiries): '
read -r inbox
case "$inbox" in
  *@*.*) ;;
  *) echo "That doesn't look like an email address. Nothing was saved."; exit 1 ;;
esac
grep -v '^export BSOE_CONTACT_EMAIL=' ~/.zshrc 2>/dev/null > ~/.zshrc.tmp || true
echo "export BSOE_CONTACT_EMAIL=$inbox" >> ~/.zshrc.tmp
mv ~/.zshrc.tmp ~/.zshrc
echo "Saved. You can close this tab."
