export const COURSE_APPROVED_COMMANDS = [
  {
    "commandId": "practice-01-test",
    "display": "./gradlew test --tests '*StudymateApplicationTests'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*StudymateApplicationTests"
    ]
  },
  {
    "commandId": "practice-02-tasks",
    "display": "./gradlew tasks",
    "executable": "./gradlew",
    "args": [
      "tasks"
    ]
  },
  {
    "commandId": "practice-03-test",
    "display": "./gradlew test --tests '*PersistenceSmokeTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*PersistenceSmokeTest"
    ]
  },
  {
    "commandId": "practice-04-test",
    "display": "./gradlew test --tests '*StudyQueryControllerTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*StudyQueryControllerTest"
    ]
  },
  {
    "commandId": "practice-05-test",
    "display": "./gradlew test --tests '*StudyCreateValidationTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*StudyCreateValidationTest"
    ]
  },
  {
    "commandId": "practice-06-test",
    "display": "./gradlew test --tests '*StudyUpdateControllerTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*StudyUpdateControllerTest"
    ]
  },
  {
    "commandId": "practice-07-test",
    "display": "./gradlew test --tests '*StudyDeleteTransactionTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*StudyDeleteTransactionTest"
    ]
  },
  {
    "commandId": "practice-08-test",
    "display": "./gradlew test --tests '*TodoRelationshipTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*TodoRelationshipTest"
    ]
  },
  {
    "commandId": "practice-09-test",
    "display": "./gradlew test --tests '*TodoQueryControllerTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*TodoQueryControllerTest"
    ]
  },
  {
    "commandId": "practice-10-test",
    "display": "./gradlew test --tests '*TodoMutationControllerTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*TodoMutationControllerTest"
    ]
  },
  {
    "commandId": "practice-11-test",
    "display": "./gradlew test --tests '*DomainExceptionTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*DomainExceptionTest"
    ]
  },
  {
    "commandId": "practice-12-test",
    "display": "./gradlew test --tests '*GlobalExceptionHandlerTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*GlobalExceptionHandlerTest"
    ]
  },
  {
    "commandId": "practice-13-test",
    "display": "./gradlew test --tests '*ApiResponseContractTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*ApiResponseContractTest"
    ]
  },
  {
    "commandId": "practice-14-test",
    "display": "./gradlew test --tests '*SignupControllerTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*SignupControllerTest"
    ]
  },
  {
    "commandId": "practice-15-test",
    "display": "./gradlew test --tests '*AuthControllerTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*AuthControllerTest"
    ]
  },
  {
    "commandId": "practice-16-test",
    "display": "./gradlew test --tests '*JwtProviderTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*JwtProviderTest"
    ]
  },
  {
    "commandId": "practice-17-test",
    "display": "./gradlew test --tests '*SecurityAuthenticationFlowTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*SecurityAuthenticationFlowTest"
    ]
  },
  {
    "commandId": "practice-18-test",
    "display": "./gradlew test --tests '*AuthorizationFlowTest'",
    "executable": "./gradlew",
    "args": [
      "test",
      "--tests",
      "*AuthorizationFlowTest"
    ]
  }
] as const;
