#include <algorithm>
#include <cstdio>
#include <queue>
#include <utility>
#include <vector>
using namespace std;
int main() {
  int O, D, S, N;
  FILE *counts = fopen("counts", "r");
  fscanf(counts, "%d%d%d%d", &O, &D, &S, &N);
  vector<vector<pair<int, double>>> graph(N);
  int a, b, z;
  double d;
  while (scanf("%d%d%lf%d", &a, &b, &d, &z) == 4) {
    graph[a].push_back({b, d});
    if (z)
      graph[b].push_back({a, d});
  }
  vector<double> dist(N, 1e9);
  for (int i = 0; i < O + D + S; i++) {
    if (i >= O && i < O + D)
      continue;
    using Item = pair<double, int>;
    priority_queue<Item, vector<Item>, greater<Item>> q;
    q.push({0, i});
    dist[i] = 0;
    vector<int> visited{i};
    while (!q.empty()) {
      auto [cost, u] = q.top();
      q.pop();
      if (cost > dist[u])
        continue;
      if (u >= O && u < O + D + S && (cost <= 1010 || (i < O && u < O + D)))
        printf("%d %d %.3f\n", i, u, cost);
      for (auto [v, m] : graph[u]) {
        if (cost + m > (i < O ? 3800 : 1010) || cost + m >= dist[v])
          continue;
        if (dist[v] > 1e8)
          visited.push_back(v);
        dist[v] = cost + m;
        q.push({dist[v], v});
      }
    }
    for (int j : visited)
      dist[j] = 1e9;
  }
}
