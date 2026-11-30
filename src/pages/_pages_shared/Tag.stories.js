import Tag from "./Tag.sc";
import TagContainer from "./TagContainer.sc";

export default {
  title: "Pills/Tag",
  component: Tag,
  args: {
    children: "Tag",
  },
};

export const Default = {};

export const Small = {
  args: {
    className: "small",
  },
};

export const OutlinedOrange = {
  args: {
    className: "outlined-orange",
  },
};

export const OutlinedBlue = {
  args: {
    className: "outlined-blue",
  },
};

export const SoftSelected = {
  args: {
    className: "soft selected",
    children: "Soft selected",
  },
};

export const Selected = {
  args: {
    className: "selected",
    children: "Selected tag",
  },
};

// TagContainer is the wrapper that arranges multiple tags in a row/wrap layout.
export const MultipleTags = () => (
  <TagContainer>
    <Tag>News</Tag>
    <Tag className="small">tag</Tag>
    <Tag className="outlined-orange">Sport</Tag>
    <Tag className="outlined-blue small">Science</Tag>
    <Tag className="selected">Story</Tag>
  </TagContainer>
);
