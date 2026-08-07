(() => {
  const baseMakeConfig = makeConfig;
  const number = (id, fallback, min, max) => {
    const value = Number(document.querySelector(id)?.value);
    return Math.min(max, Math.max(min, Number.isFinite(value) ? value : fallback));
  };
  const checked = id => Boolean(document.querySelector(id)?.checked);

  makeConfig = function(owner, repo) {
    const config = baseMakeConfig(owner, repo);
    const globalRadius = number('#policyRadius', 1000, 0, 1000);
    config.policy = {
      siteDetectionRadiusM: globalRadius,
      operatorInactivityTimeoutMinutes: number('#policyTimeout', 240, 1, 1440),
      allowPersonalCaptureOutsideSite: checked('#policyPersonal'),
      keepOperatorSessionWhenSwitchingSites: checked('#policyKeepOperator'),
      autoLockNearestSite: checked('#policyAutoSite'),
      requireInsideRadiusForOrganizationCapture: checked('#policyRequireRadius')
    };
    config.operators = config.operators.map(operator => ({
      ...operator,
      defaultRadiusM: Math.min(1000, Math.max(0, Number(operator.defaultRadiusM) || globalRadius))
    }));
    return config;
  };

  const setTestingDefaults = () => {
    document.querySelectorAll('.operator .radius').forEach(input => {
      if (!input.dataset.policyInitialised) {
        input.value = '1000';
        input.dispatchEvent(new Event('input', { bubbles: true }));
        input.dataset.policyInitialised = 'true';
      }
    });
  };
  setTestingDefaults();
  new MutationObserver(setTestingDefaults).observe(document.querySelector('#operators'), { childList: true, subtree: true });
})();
