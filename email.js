const placeholders = document.querySelectorAll(".email");

for (const placeholder of placeholders) {
  const { user, domain } = placeholder.dataset;
  const address = `${user}@${domain}`;

  const link = document.createElement("a");
  link.href = `mailto:${address}`;
  link.textContent = address;

  placeholder.replaceChildren(link);
}
