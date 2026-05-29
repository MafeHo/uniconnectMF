import { IEventSubscriptionRepository } from '../../../domain/repositories';

export class GetSubscribedCategories {
  private subscriptionRepo: IEventSubscriptionRepository;

  constructor(subscriptionRepo: IEventSubscriptionRepository) {
    this.subscriptionRepo = subscriptionRepo;
  }

  async execute(userId: number): Promise<{ categoryId: number }[]> {
    return this.subscriptionRepo.findByUser(userId);
  }
}
export default GetSubscribedCategories;
