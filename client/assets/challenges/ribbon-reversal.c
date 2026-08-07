#include <stdio.h>
#include <string.h>

int main(void) {
  char core[] = "nobbir_eht_esrever";
  char answer[64] = "";
  for (int i = strlen(core) - 1; i >= 0; i--) {
    strncat(answer, &core[i], 1);
  }
  puts("Wrap the produced value in the platform flag format.");
}
