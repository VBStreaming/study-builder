function providerApi() {
  if (!window.studyBuilder?.provider) {
    throw new Error("Provider settings are available only in the desktop app.");
  }
  return window.studyBuilder.provider;
}

export const providerService = {
  list: () => providerApi().list(),
  listModels: (input) => providerApi().listModels(input),
  save: (input) => providerApi().save(input),
  test: (input) => providerApi().test(input),
  cancelTest: (input) => providerApi().cancelTest(input),
  setDefault: (input) => providerApi().setDefault(input),
  remove: (input) => providerApi().remove(input),
  replaceKey: (input) => providerApi().replaceKey(input),
  clearKey: (input) => providerApi().clearKey(input),
  authStatus: (input) => providerApi().authStatus(input),
  login: (input) => providerApi().login(input),
};
