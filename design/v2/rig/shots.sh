#!/bin/bash
# Re-takes every PNG in /tmp/screens/out. Needs /tmp/screens/serve.sh running (port 3900).
cd /tmp/screens/tools; B=http://localhost:3900; O=/tmp/screens/out
S="$B/o/northwind/p/p_shop/sessions?c="; M="$B/m/northwind/c/"
node shot.cjs "${S}c_412" $O/main-desktop.png desktop
node shot.cjs "${M}c_412" $O/main-phone.png phone
node shot.cjs "${S}c_412" $O/menu-desktop.png desktop "" '[data-testid="scope-box"]' wait:800
node shot.cjs "${M}c_412" $O/menu-phone.png phone "" 'button[aria-label^="Sessions"]' wait:800
node shot.cjs "${S}c_421" $O/for-you-desktop.png desktop "" '[data-testid="for-you-chip"]' wait:800
node shot.cjs "${M}c_421" $O/for-you-phone.png phone "" '[data-testid="for-you-chip"]' wait:800
node shot.cjs "${S}c_418" $O/ask-desktop.png desktop
node shot.cjs "${M}c_418" $O/ask-phone.png phone
node shot.cjs "${S}c_415" $O/details-desktop.png desktop "" '[data-testid="check-progress"] summary' wait:600 mouse:900,750
node shot.cjs "${M}c_412" $O/details-phone.png phone "" '[data-testid="header-state"]' wait:1200
node shot.cjs "$B/o/northwind/p/p_shop/issues" $O/issue-desktop.png desktop "" 'main >> text=Checkout: pay with Apple Pay' wait:1500
node shot.cjs "$B/m/northwind/p/p_shop?tab=issues" $O/issue-phone.png phone "" 'text=Checkout: pay with Apple Pay' wait:1200 'button[aria-label="Issue details"]' wait:1000 'eval:document.activeElement.blur()'
for s in skills connectors members secrets; do
  node shot.cjs "${S}c_412&settings=$s" $O/settings-$s-desktop.png desktop "" 'eval:document.activeElement.blur()'
  node shot.cjs "$B/m/northwind/settings?settings=$s" $O/settings-$s-phone.png phone "" 'eval:document.activeElement.blur()'
done
node shot.cjs "$B/m/northwind/settings?settings=skills" $O/settings-menu-phone.png phone "" 'button:has(svg.lucide-panel-left)' wait:800 'eval:document.activeElement.blur()'
