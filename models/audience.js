// Who a service or portfolio piece is for. "unisex" shows in both collections.
export const AUDIENCES = ['women', 'men', 'unisex'];

export const audienceField = {
  type: String,
  enum: { values: AUDIENCES, message: 'Please choose Women, Men or Everyone' },
  default: 'unisex',
  index: true,
};
