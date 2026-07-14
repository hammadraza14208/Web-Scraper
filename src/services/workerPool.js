import logger from '../logger/logger.js';

/**
 * Worker Pool Manager
 * Controls parallel task execution with concurrency limits
 * Prevents memory overload and respects rate limiting
 */
class WorkerPool {
  constructor(maxConcurrent = 5) {
    this.maxConcurrent = maxConcurrent;
    this.activeWorkers = 0;
    this.queue = [];
    this.results = [];
  }

  /**
   * Add a task to the queue
   */
  async addTask(taskFunction, taskName = 'Task') {
    return new Promise((resolve, reject) => {
      this.queue.push({
        fn: taskFunction,
        name: taskName,
        resolve,
        reject,
      });

      this.procesQueue();
    });
  }

  /**
   * Process queue - execute tasks up to concurrent limit
   */
  async procesQueue() {
    while (this.activeWorkers < this.maxConcurrent && this.queue.length > 0) {
      const task = this.queue.shift();
      this.activeWorkers++;

      // Execute task without blocking
      this.executeTask(task);
    }
  }

  /**
   * Execute a single task
   */
  async executeTask(task) {
    try {
      logger.debug(`Worker started: ${task.name}`);

      const result = await task.fn();

      logger.debug(`Worker completed: ${task.name}`);

      task.resolve(result);
      this.results.push(result);
    } catch (error) {
      logger.debug(`Worker failed: ${task.name}`, { error: error.message });
      task.reject(error);
    } finally {
      this.activeWorkers--;
      this.procesQueue();
    }
  }

  /**
   * Wait for all tasks to complete
   */
  async waitAll() {
    while (this.queue.length > 0 || this.activeWorkers > 0) {
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    return this.results;
  }

  /**
   * Get pool status
   */
  getStatus() {
    return {
      activeWorkers: this.activeWorkers,
      queueLength: this.queue.length,
      totalCompleted: this.results.length,
      isBusy: this.activeWorkers > 0 || this.queue.length > 0,
    };
  }

  /**
   * Reset pool
   */
  reset() {
    this.queue = [];
    this.results = [];
    this.activeWorkers = 0;
  }
}

export default WorkerPool;
