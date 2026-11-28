angular.module('queryCoach', [])
  .factory('CoachApi', ['$http', function ($http) {
    return {
      draftSql: function (question) {
        return $http.post('/api/coach', { question: question });
      }
    };
  }])
  .controller('CoachController', ['CoachApi', function (CoachApi) {
    var vm = this;

    vm.question = '';
    vm.isLoading = false;
    vm.error = '';
    vm.sql = '';
    vm.explanation = '';
    vm.mode = '';

    vm.useExample = function (question) {
      vm.question = question;
      vm.error = '';
    };

    vm.submitQuestion = function () {
      if (!vm.question || !vm.question.trim()) {
        vm.error = 'Please enter a question first.';
        return;
      }

      vm.isLoading = true;
      vm.error = '';
      vm.sql = '';
      vm.explanation = '';
      vm.mode = '';

      CoachApi.draftSql(vm.question.trim())
        .then(function (response) {
          vm.sql = response.data.sql;
          vm.explanation = response.data.explanation;
          vm.mode = response.data.mode;
        })
        .catch(function (response) {
          if (!response.status) {
            vm.error = 'Could not reach Query Coach. Check that the local Node.js server is running.';
          } else if (response.data && response.data.error) {
            vm.error = response.status === 502
              ? 'The server responded, but Vertex AI could not complete the request. Check the server terminal for the detailed error.'
              : response.data.error;
          } else {
            vm.error = 'The request could not be completed. Please try again.';
          }
        })
        .finally(function () {
          vm.isLoading = false;
        });
    };
  }]);
