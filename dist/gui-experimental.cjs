const { Plugin, Command } = require("@opencode/plugin/gui");

module.exports = Plugin.define({
  i18n: {
    en: {
      "command.about": "OpenUI: About (TUI plugin)",
      "toast.about": "OpenUI TUI plugin is active. Use the `openui` agent to generate ```openui blocks."
    }
  },
  setup(ctx) {
    ctx.add(Command, () => ({
      id: "about",
      title: ctx.t("command.about"),
      run: () => {
        try {
          if (ctx.ui && ctx.ui.toast && typeof ctx.ui.toast.show === "function") {
            ctx.ui.toast.show({ message: ctx.t("toast.about"), variant: "info" });
          }
        } catch {}
      }
    }));
  }
});